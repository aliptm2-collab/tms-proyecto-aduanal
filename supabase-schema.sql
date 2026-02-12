-- ============================================================
-- TranspoTMS Database Schema
-- Paste this ENTIRE file into Supabase SQL Editor and click Run
-- ============================================================

-- 1. PROFILES (extends Supabase auth.users)
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text,
  full_name text,
  role text not null default 'client' check (role in ('admin', 'client')),
  client_id uuid,
  created_at timestamptz default now()
);

-- Auto-create profile when user signs up
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', ''), 'client');
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. CLIENTS
create table public.clients (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  short_id text unique not null,
  email text,
  phone text,
  address text,
  created_at timestamptz default now()
);

-- 3. DRIVERS
create table public.drivers (
  id uuid default gen_random_uuid() primary key,
  driver_code text unique not null,
  name text not null,
  license text,
  phone text,
  status text default 'available' check (status in ('available', 'on_route', 'off_duty')),
  rating numeric(2,1) default 0,
  created_at timestamptz default now()
);

-- 4. VEHICLES
create table public.vehicles (
  id uuid default gen_random_uuid() primary key,
  vehicle_code text unique not null,
  type text not null,
  plate text not null,
  capacity text,
  status text default 'available' check (status in ('available', 'in_use', 'maintenance')),
  mileage text,
  fuel_level integer default 100 check (fuel_level >= 0 and fuel_level <= 100),
  last_service date,
  created_at timestamptz default now()
);

-- 5. ORDERS
create table public.orders (
  id uuid default gen_random_uuid() primary key,
  order_code text unique not null,
  client_id uuid references public.clients(id),
  customer_name text not null,
  origin text not null,
  destination text not null,
  cargo text,
  weight text,
  status text default 'pending' check (status in ('pending', 'dispatched', 'in_transit', 'delivered', 'cancelled')),
  driver_id uuid references public.drivers(id),
  vehicle_id uuid references public.vehicles(id),
  eta date,
  created_at timestamptz default now()
);

-- 6. GEOFENCES
create table public.geofences (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  lat double precision not null,
  lng double precision not null,
  radius integer not null default 500,
  trigger_type text default 'both' check (trigger_type in ('enter', 'exit', 'both')),
  active boolean default true,
  created_at timestamptz default now()
);

-- 7. TRIPS
create table public.trips (
  id uuid default gen_random_uuid() primary key,
  trip_code text unique not null,
  vehicle_id uuid references public.vehicles(id),
  driver_id uuid references public.drivers(id),
  order_id uuid references public.orders(id),
  start_time timestamptz,
  end_time timestamptz,
  distance text,
  avg_speed text,
  max_speed text,
  fuel_used text,
  status text default 'in_progress' check (status in ('in_progress', 'completed')),
  created_at timestamptz default now()
);

-- 8. SPEED VIOLATIONS
create table public.speed_violations (
  id uuid default gen_random_uuid() primary key,
  vehicle_id uuid references public.vehicles(id),
  driver_id uuid references public.drivers(id),
  speed integer not null,
  speed_limit integer not null,
  location text,
  occurred_at timestamptz default now(),
  duration text,
  severity text default 'low' check (severity in ('low', 'medium', 'high')),
  created_at timestamptz default now()
);

-- 9. ALERTS
create table public.alerts (
  id uuid default gen_random_uuid() primary key,
  type text not null,
  title text not null,
  subtitle text,
  icon text default '🔔',
  color text default '#6b7280',
  read boolean default false,
  created_at timestamptz default now()
);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table public.profiles enable row level security;
alter table public.clients enable row level security;
alter table public.orders enable row level security;
alter table public.drivers enable row level security;
alter table public.vehicles enable row level security;
alter table public.geofences enable row level security;
alter table public.trips enable row level security;
alter table public.speed_violations enable row level security;
alter table public.alerts enable row level security;

-- Helper functions
create or replace function public.get_user_role()
returns text as $$
  select role from public.profiles where id = auth.uid();
$$ language sql security definer;

create or replace function public.get_user_client_id()
returns uuid as $$
  select client_id from public.profiles where id = auth.uid();
$$ language sql security definer;

-- PROFILES
create policy "Users view own profile" on public.profiles for select using (auth.uid() = id);
create policy "Admins view all profiles" on public.profiles for select using (get_user_role() = 'admin');
create policy "Admins update profiles" on public.profiles for update using (get_user_role() = 'admin');

-- CLIENTS
create policy "Admins full access clients" on public.clients for all using (get_user_role() = 'admin');
create policy "Clients view own company" on public.clients for select using (id = get_user_client_id());

-- ORDERS
create policy "Admins full access orders" on public.orders for all using (get_user_role() = 'admin');
create policy "Clients view own orders" on public.orders for select using (client_id = get_user_client_id());

-- DRIVERS
create policy "Admins full access drivers" on public.drivers for all using (get_user_role() = 'admin');
create policy "Clients view order drivers" on public.drivers for select using (
  get_user_role() = 'client' and id in (select driver_id from public.orders where client_id = get_user_client_id())
);

-- VEHICLES
create policy "Admins full access vehicles" on public.vehicles for all using (get_user_role() = 'admin');
create policy "Clients view order vehicles" on public.vehicles for select using (
  get_user_role() = 'client' and id in (select vehicle_id from public.orders where client_id = get_user_client_id())
);

-- ADMIN-ONLY TABLES
create policy "Admins full geofences" on public.geofences for all using (get_user_role() = 'admin');
create policy "Admins full trips" on public.trips for all using (get_user_role() = 'admin');
create policy "Admins full violations" on public.speed_violations for all using (get_user_role() = 'admin');
create policy "Admins full alerts" on public.alerts for all using (get_user_role() = 'admin');

-- ============================================================
-- SAMPLE DATA
-- ============================================================
insert into public.clients (short_id, name, email, phone) values
  ('acme', 'Acme Corp', 'ops@acme.com', '+1 555-1000'),
  ('freshfoods', 'Fresh Foods Ltd', 'logistics@freshfoods.com', '+1 555-2000'),
  ('buildright', 'BuildRight Inc', 'dispatch@buildright.com', '+1 555-3000'),
  ('medisupply', 'MediSupply Co', 'ops@medisupply.com', '+1 555-4000');

insert into public.drivers (driver_code, name, license, phone, status, rating) values
  ('DRV-001', 'Carlos Mendez', 'CDL-A', '+1 555-0142', 'on_route', 4.8),
  ('DRV-002', 'Sarah Kim', 'CDL-B', '+1 555-0198', 'available', 4.9),
  ('DRV-003', 'James Wilson', 'CDL-A', '+1 555-0234', 'on_route', 4.6),
  ('DRV-004', 'Priya Sharma', 'CDL-B', '+1 555-0311', 'off_duty', 4.7);

insert into public.vehicles (vehicle_code, type, plate, capacity, status, mileage, fuel_level, last_service) values
  ('VH-001', 'Semi Truck', 'TRK-4821', '8,000 kg', 'in_use', '124,300 km', 72, '2026-01-10'),
  ('VH-002', 'Box Truck', 'BOX-1156', '3,500 kg', 'in_use', '67,800 km', 45, '2026-01-22'),
  ('VH-003', 'Flatbed', 'FLT-7793', '12,000 kg', 'available', '89,150 km', 88, '2025-12-15'),
  ('VH-004', 'Refrigerated Van', 'REF-3347', '2,000 kg', 'maintenance', '45,200 km', 23, '2026-02-01');

insert into public.orders (order_code, client_id, customer_name, origin, destination, cargo, weight, status, driver_id, vehicle_id, eta) values
  ('ORD-001', (select id from clients where short_id='acme'), 'Acme Corp', 'Warehouse A - Downtown', 'Port District, Bay 12', 'Electronics', '2,400 kg', 'in_transit',
    (select id from drivers where driver_code='DRV-001'), (select id from vehicles where vehicle_code='VH-001'), '2026-02-06'),
  ('ORD-002', (select id from clients where short_id='freshfoods'), 'Fresh Foods Ltd', 'Cold Storage Unit 3', 'Metro Supermarket Chain', 'Perishables', '1,800 kg', 'pending', null, null, '2026-02-07'),
  ('ORD-003', (select id from clients where short_id='buildright'), 'BuildRight Inc', 'Quarry Site North', 'Construction Site Delta', 'Building Materials', '5,200 kg', 'delivered',
    (select id from drivers where driver_code='DRV-002'), (select id from vehicles where vehicle_code='VH-003'), '2026-01-22'),
  ('ORD-004', (select id from clients where short_id='medisupply'), 'MediSupply Co', 'Pharma Depot East', 'Regional Hospital', 'Medical Supplies', '320 kg', 'dispatched',
    (select id from drivers where driver_code='DRV-003'), (select id from vehicles where vehicle_code='VH-002'), '2026-02-05');

insert into public.geofences (name, lat, lng, radius, trigger_type) values
  ('Warehouse A', 32.5149, -117.0382, 500, 'enter'),
  ('Port District', 32.6830, -116.8310, 800, 'both'),
  ('City Center', 32.5300, -117.0200, 1200, 'exit');

insert into public.alerts (type, title, subtitle, icon, color) values
  ('speed', 'Speed violation: TRK-4821 at 112 km/h', 'Hwy 94 · 2026-01-28 11:42', '⚠️', '#ef4444'),
  ('geofence', 'BOX-1156 entered Warehouse A zone', 'Geofence alert · 2026-02-04', '📍', '#3b82f6'),
  ('fuel', 'REF-3347 fuel critically low (23%)', 'Requires refuel', '⛽', '#f59e0b'),
  ('maintenance', 'REF-3347 overdue for service', 'Mileage limit exceeded', '🔧', '#f59e0b');
