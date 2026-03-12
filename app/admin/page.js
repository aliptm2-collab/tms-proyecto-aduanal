'use client'
import { useState, useEffect, useCallback, useRef } from 'react'
import { createClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'

const S = {
  app: { display:'flex', height:'100vh', background:'#f8f9fb', color:'#1e2a3a' },
  sidebar: { width:250, background:'#ffffff', borderRight:'1px solid #e2e5eb', display:'flex', flexDirection:'column', flexShrink:0 },
  logo: { width:40, height:40, borderRadius:12, background:'#c22040', display:'flex', alignItems:'center', justifyContent:'center', fontSize:18, fontWeight:800, color:'#fff', flexShrink:0, letterSpacing:'-0.5px' },
  navBtn: (a) => ({ display:'flex', alignItems:'center', gap:12, width:'100%', padding:'11px 16px', background:a?'#fdf2f4':'transparent', border:a?'1px solid rgba(194,32,64,0.12)':'1px solid transparent', borderRadius:10, color:a?'#c22040':'#5c6a7e', fontSize:13.5, fontWeight:a?600:500, cursor:'pointer', marginBottom:2, transition:'all 0.15s' }),
  main: { flex:1, overflow:'auto', padding:'32px 40px' },
  btnP: { padding:'11px 24px', background:'#c22040', border:'none', borderRadius:10, color:'#fff', fontSize:13.5, fontWeight:700, cursor:'pointer', letterSpacing:'-0.1px' },
  btnS: { padding:'11px 24px', background:'#ffffff', border:'1px solid #e2e5eb', borderRadius:10, color:'#1e2a3a', fontSize:13.5, fontWeight:600, cursor:'pointer' },
  card: { background:'#ffffff', border:'1px solid #e2e5eb', borderRadius:14, padding:24, marginBottom:20 },
  statGrid: { display:'flex', gap:16, flexWrap:'wrap', marginBottom:32 },
  statCard: { background:'#ffffff', border:'1px solid #e2e5eb', borderRadius:14, padding:'24px 28px', flex:1, minWidth:180 },
  grid2: { display:'grid', gridTemplateColumns:'1fr 1fr', gap:20 },
  tWrap: { background:'#ffffff', border:'1px solid #e2e5eb', borderRadius:14, overflow:'auto' },
  table: { width:'100%', borderCollapse:'collapse' },
  th: { padding:'13px 20px', textAlign:'left', fontSize:11, fontWeight:600, color:'#8895a7', textTransform:'uppercase', letterSpacing:'1px', borderBottom:'1px solid #e2e5eb', background:'#f8f9fb', fontFamily:"'SF Mono','Fira Code',monospace", whiteSpace:'nowrap' },
  td: { padding:'13px 20px', fontSize:13, borderBottom:'1px solid #eff1f5' },
  mono: { fontFamily:"'SF Mono','Fira Code','Roboto Mono',monospace" },
  sel: { padding:'6px 10px', background:'#f8f9fb', border:'1px solid #e2e5eb', borderRadius:8, color:'#1e2a3a', fontSize:12, fontFamily:"'SF Mono','Fira Code',monospace", outline:'none', cursor:'pointer' },
  inp: { width:'100%', padding:'12px 16px', background:'#ffffff', border:'1px solid #e2e5eb', borderRadius:10, color:'#1e2a3a', fontSize:14, outline:'none' },
  overlay: { position:'fixed', inset:0, background:'rgba(22,32,51,0.4)', backdropFilter:'blur(8px)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1000 },
  modal: { background:'#ffffff', border:'1px solid #e2e5eb', borderRadius:18, padding:32, width:'100%', maxWidth:520, maxHeight:'85vh', overflow:'auto', boxShadow:'0 20px 60px rgba(0,0,0,0.12)' },
  fuelFill: (p) => ({ height:8, borderRadius:4, width:`${p}%`, background:p>60?'#10b981':p>30?'#f59e0b':'#ef4444', transition:'width 0.5s' }),
  alert: (c) => ({ background:'#ffffff', borderLeft:`3px solid ${c}`, border:'1px solid #e2e5eb', borderLeftColor:c, borderLeftWidth:3, borderRadius:'0 12px 12px 0', padding:'14px 18px', marginBottom:10, display:'flex', alignItems:'center', gap:14 }),
}

const STATUS = {
  pending:{ l:'Pendiente',c:'#f59e0b' }, dispatched:{ l:'Despachado',c:'#3b82f6' },
  in_transit:{ l:'En Tránsito',c:'#8b5cf6' }, delivered:{ l:'Entregado',c:'#10b981' },
  cancelled:{ l:'Cancelado',c:'#ef4444' }, available:{ l:'Disponible',c:'#10b981' },
  on_route:{ l:'En Ruta',c:'#8b5cf6' }, off_duty:{ l:'Fuera de Servicio',c:'#6b7280' },
  in_use:{ l:'En Uso',c:'#3b82f6' }, maintenance:{ l:'Mantenimiento',c:'#f59e0b' },
  completed:{ l:'Completado',c:'#10b981' }, in_progress:{ l:'En Progreso',c:'#8b5cf6' },
}

function Badge({ status }) {
  const s = STATUS[status] || { l:status, c:'#6b7280' }
  return <span style={{ display:'inline-flex', alignItems:'center', gap:6, padding:'4px 12px', borderRadius:20, fontSize:11.5, fontWeight:600, ...S.mono, color:s.c, background:`${s.c}10`, border:`1px solid ${s.c}20` }}>
    <span style={{ width:6, height:6, borderRadius:'50%', background:s.c }}/>{s.l}
  </span>
}

function FL({ label, children }) {
  return <div style={{ marginBottom:16 }}><label style={{ display:'block', fontSize:11, color:'#8895a7', textTransform:'uppercase', letterSpacing:1, marginBottom:6, fontWeight:600 }}>{label}</label>{children}</div>
}

const TABS = [
  { id:'dashboard', l:'Dashboard', i:'⬡' }, { id:'livemap', l:'Mapa GPS', i:'📡' },
  { id:'orders', l:'Envíos', i:'⬢' }, { id:'drivers', l:'Operadores', i:'◎' },
  { id:'vehicles', l:'Flota', i:'◈' }, { id:'dispatch', l:'Despacho', i:'▣' },
  { id:'geofences', l:'Geocercas', i:'⊡' }, { id:'trips', l:'Historial', i:'↺' },
  { id:'speed', l:'Velocidad', i:'⚡' }, { id:'clients', l:'Clientes', i:'👥' },
  { id:'alerts', l:'Alertas', i:'🔔' },
  { id:'users', l:'Usuarios', i:'🔐' },
]

const ROUTES = [
  [{lat:32.5149,lng:-117.0382},{lat:32.4800,lng:-117.0600},{lat:32.4200,lng:-117.0900},{lat:32.3500,lng:-117.0500},{lat:32.2700,lng:-116.9800},{lat:32.1800,lng:-116.9200},{lat:32.0800,lng:-116.8500},{lat:31.8700,lng:-116.6600}],
  [{lat:32.5300,lng:-117.0200},{lat:32.5400,lng:-116.9500},{lat:32.5500,lng:-116.8800},{lat:32.5600,lng:-116.8000},{lat:32.5700,lng:-116.7200},{lat:32.5650,lng:-116.6400},{lat:32.5720,lng:-116.5800}],
  [{lat:32.5149,lng:-117.0382},{lat:32.5200,lng:-117.0250},{lat:32.5300,lng:-117.0100},{lat:32.5250,lng:-116.9950},{lat:32.5150,lng:-117.0050},{lat:32.5100,lng:-117.0200},{lat:32.5149,lng:-117.0382}],
  [{lat:32.5400,lng:-117.0500},{lat:32.5450,lng:-117.0350},{lat:32.5500,lng:-117.0200},{lat:32.5550,lng:-117.0050},{lat:32.5500,lng:-116.9900},{lat:32.5600,lng:-116.9750},{lat:32.5650,lng:-116.9600}],
]

function LiveMapTab({ vehicles, drivers, orders, geofences }) {
  const mapRef = useRef(null)
  const mapInstanceRef = useRef(null)
  const markersRef = useRef({})
  const circlesRef = useRef([])
  const [L, setL] = useState(null)
  const [selected, setSelected] = useState(null)
  const [positions, setPositions] = useState({})
  const [mode, setMode] = useState('demo')
  const [traccarUrl, setTraccarUrl] = useState('')
  const [traccarUser, setTraccarUser] = useState('')
  const [traccarPass, setTraccarPass] = useState('')
  const [traccarStatus, setTraccarStatus] = useState('')
  const routeIdx = useRef({})

  useEffect(() => {
    if (typeof window === 'undefined') return
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css'
    document.head.appendChild(link)
    const script = document.createElement('script')
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js'
    script.onload = () => setL(window.L)
    document.head.appendChild(script)
    return () => { link.remove(); script.remove() }
  }, [])

  useEffect(() => {
    if (!L || !mapRef.current || mapInstanceRef.current) return
    const map = L.map(mapRef.current, { zoomControl:false }).setView([32.52, -117.02], 12)
    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      attribution: '© OpenStreetMap © CARTO', maxZoom: 19
    }).addTo(map)
    L.control.zoom({ position:'bottomright' }).addTo(map)
    mapInstanceRef.current = map
    return () => { map.remove(); mapInstanceRef.current = null }
  }, [L])

  useEffect(() => {
    if (!mapInstanceRef.current || !L) return
    circlesRef.current.forEach(c => c.remove())
    circlesRef.current = geofences.filter(g => g.active).map(g => {
      return L.circle([g.lat, g.lng], {
        radius: g.radius, color: '#c22040', fillColor: '#c22040', fillOpacity: 0.08,
        weight: 2, dashArray: '6,4'
      }).bindTooltip(g.name, { permanent:false, direction:'top' }).addTo(mapInstanceRef.current)
    })
  }, [L, geofences])

  const activeVehicles = vehicles.filter(v => v.status === 'in_use')

  useEffect(() => {
    if (mode !== 'demo' || !activeVehicles.length) return
    activeVehicles.forEach((v, i) => {
      if (!routeIdx.current[v.id]) routeIdx.current[v.id] = { route: i % ROUTES.length, step: Math.floor(Math.random() * 3) }
    })
    const interval = setInterval(() => {
      setPositions(prev => {
        const next = { ...prev }
        activeVehicles.forEach(v => {
          const ri = routeIdx.current[v.id]
          if (!ri) return
          const route = ROUTES[ri.route]
          const pt = route[ri.step]
          const jitter = () => (Math.random() - 0.5) * 0.002
          next[v.id] = {
            lat: pt.lat + jitter(), lng: pt.lng + jitter(),
            speed: Math.floor(40 + Math.random() * 60),
            heading: Math.floor(Math.random() * 360),
            ignition: true,
            updated: new Date().toLocaleTimeString()
          }
          ri.step = (ri.step + 1) % route.length
        })
        return next
      })
    }, 3000)
    return () => clearInterval(interval)
  }, [mode, activeVehicles.length])

  useEffect(() => {
    if (!mapInstanceRef.current || !L || !Object.keys(positions).length) return
    const map = mapInstanceRef.current
    activeVehicles.forEach(v => {
      const pos = positions[v.id]
      if (!pos) return
      const order = orders.find(o => o.vehicle_id === v.id && ['in_transit','dispatched'].includes(o.status))
      const driver = drivers.find(d => d.id === order?.driver_id)
      const icon = L.divIcon({
        className: '',
        html: '<div style="width:32px;height:32px;border-radius:50%;background:#c22040;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;font-size:14px;color:#fff;cursor:pointer">🚛</div>',
        iconSize: [32, 32], iconAnchor: [16, 16]
      })
      if (markersRef.current[v.id]) {
        markersRef.current[v.id].setLatLng([pos.lat, pos.lng])
      } else {
        const marker = L.marker([pos.lat, pos.lng], { icon })
          .bindPopup('<b>' + v.plate + '</b><br/>' + v.type + '<br/>' + (driver?.name || 'Sin operador') + '<br/>' + (order?.cargo || '') + '<br/>' + pos.speed + ' km/h')
          .addTo(map)
        marker.on('click', () => setSelected(v.id))
        markersRef.current[v.id] = marker
      }
    })
  }, [positions, L])

  const selectedVehicle = vehicles.find(v => v.id === selected)
  const selectedPos = positions[selected]
  const selectedOrder = orders.find(o => o.vehicle_id === selected && ['in_transit','dispatched'].includes(o.status))
  const selectedDriver = drivers.find(d => d.id === selectedOrder?.driver_id)

  function flyTo(vid) {
    const pos = positions[vid]
    if (pos && mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([pos.lat, pos.lng], 14, { duration: 1.5 })
      setSelected(vid)
    }
  }

  return <div style={{ display:'flex', gap:0, height:'calc(100vh - 160px)', borderRadius:14, overflow:'hidden', border:'1px solid #e2e5eb' }}>
    <div style={{ flex:1, position:'relative' }}>
      <div ref={mapRef} style={{ width:'100%', height:'100%' }}/>
      <div style={{ position:'absolute', top:12, left:12, zIndex:1000, display:'flex', gap:8, flexWrap:'wrap' }}>
        <button onClick={() => setMode('demo')} style={{ padding:'8px 14px', borderRadius:8, border:'1px solid #e2e5eb', background:mode==='demo'?'#c22040':'#fff', color:mode==='demo'?'#fff':'#1e2a3a', fontSize:12, fontWeight:600, cursor:'pointer' }}>● Demo</button>
        <button onClick={() => setMode('traccar')} style={{ padding:'8px 14px', borderRadius:8, border:'1px solid #e2e5eb', background:mode==='traccar'?'#c22040':'#fff', color:mode==='traccar'?'#fff':'#1e2a3a', fontSize:12, fontWeight:600, cursor:'pointer' }}>📡 Traccar</button>
        <div style={{ width:'100%' }}/>
        {activeVehicles.map(v => (
          <button key={v.id} onClick={() => flyTo(v.id)} style={{ padding:'6px 12px', borderRadius:20, border:selected===v.id?'2px solid #c22040':'1px solid #e2e5eb', background:'#fff', color:selected===v.id?'#c22040':'#5c6a7e', fontSize:11, fontWeight:600, cursor:'pointer', ...S.mono }}>{v.plate}</button>
        ))}
      </div>
      {mode === 'traccar' && (
        <div style={{ position:'absolute', bottom:12, left:12, zIndex:1000, background:'#fff', borderRadius:12, padding:16, border:'1px solid #e2e5eb', width:300, boxShadow:'0 4px 16px rgba(0,0,0,0.1)' }}>
          <div style={{ fontSize:13, fontWeight:700, marginBottom:10, color:'#162033' }}>Conexión Traccar</div>
          <input style={{ ...S.inp, fontSize:12, padding:10, marginBottom:8 }} placeholder="URL (ej: https://demo.traccar.org/api)" value={traccarUrl} onChange={e => setTraccarUrl(e.target.value)}/>
          <div style={{ display:'flex', gap:8, marginBottom:8 }}>
            <input style={{ ...S.inp, fontSize:12, padding:10 }} placeholder="Usuario" value={traccarUser} onChange={e => setTraccarUser(e.target.value)}/>
            <input style={{ ...S.inp, fontSize:12, padding:10 }} placeholder="Contraseña" type="password" value={traccarPass} onChange={e => setTraccarPass(e.target.value)}/>
          </div>
          <button onClick={async () => {
  setTraccarStatus('Conectando...')
  try {
    const res = await fetch('/api/traccar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: traccarUrl, email: traccarUser, password: traccarPass, endpoint: 'positions' })
    })
    const data = await res.json()
    if (data.error) { setTraccarStatus('Error: ' + data.error); return }
    setTraccarStatus('Conectado ✓ ' + data.length + ' posiciones')
    setMode('traccar')
    const posMap = {}
    data.forEach(p => { posMap[p.deviceId] = { lat: p.latitude, lng: p.longitude, speed: p.speed, heading: p.course, ignition: p.attributes?.ignition, updated: new Date(p.fixTime).toLocaleTimeString() }})
    setPositions(posMap)
  } catch(e) { setTraccarStatus('Error: ' + e.message) }
}} style={{ ...S.btnP, width:'100%', padding:10, fontSize:12 }}>Conectar</button>
          {traccarStatus && <div style={{ fontSize:11, color:'#8895a7', marginTop:8, ...S.mono }}>{traccarStatus}</div>}
          <div style={{ fontSize:10, color:'#8895a7', marginTop:8, lineHeight:1.4 }}>Compatible: Teltonika FMB120/FMB920, Queclink, CalAmp. Traccar Server (gratis).</div>
        </div>
      )}
      <div style={{ position:'absolute', bottom:12, right:12, zIndex:1000, background:'#fff', borderRadius:10, padding:'10px 14px', border:'1px solid #e2e5eb', fontSize:11, display:'flex', gap:16 }}>
        <span style={{ display:'flex', alignItems:'center', gap:4 }}><span style={{ width:10, height:10, borderRadius:'50%', background:'#c22040', display:'inline-block' }}/> Vehículos</span>
        <span style={{ display:'flex', alignItems:'center', gap:4 }}><span style={{ width:10, height:10, borderRadius:'50%', background:'transparent', border:'2px solid #c22040', display:'inline-block' }}/> Geocercas</span>
      </div>
    </div>
    <div style={{ width:280, background:'#fff', borderLeft:'1px solid #e2e5eb', overflowY:'auto', flexShrink:0 }}>
      <div style={{ padding:'16px 18px', borderBottom:'1px solid #e2e5eb' }}>
        <div style={{ fontSize:14, fontWeight:700, color:'#162033' }}>Telemetría</div>
        <div style={{ fontSize:11, color:'#8895a7', marginTop:2 }}>{mode === 'demo' ? '● Modo Simulación' : '📡 Traccar API'}</div>
      </div>
      {selectedVehicle && selectedPos ? (
        <div style={{ padding:18 }}>
          <div style={{ fontSize:16, fontWeight:700, color:'#162033', marginBottom:4, ...S.mono }}>{selectedVehicle.plate}</div>
          <div style={{ fontSize:12, color:'#5c6a7e', marginBottom:16 }}>{selectedVehicle.type}</div>
          {selectedDriver && <div style={{ background:'#f8f9fb', borderRadius:10, padding:12, marginBottom:16, border:'1px solid #eff1f5' }}>
            <div style={{ fontSize:10, color:'#8895a7', textTransform:'uppercase', letterSpacing:1, marginBottom:4 }}>Operador</div>
            <div style={{ fontSize:13, fontWeight:600, color:'#1e2a3a' }}>{selectedDriver.name}</div>
            <div style={{ fontSize:11, color:'#8895a7', ...S.mono }}>{selectedDriver.phone}</div>
          </div>}
          {selectedOrder && <div style={{ background:'#f8f9fb', borderRadius:10, padding:12, marginBottom:16, border:'1px solid #eff1f5' }}>
            <div style={{ fontSize:10, color:'#8895a7', textTransform:'uppercase', letterSpacing:1, marginBottom:4 }}>Envío</div>
            <div style={{ fontSize:13, fontWeight:600, color:'#1e2a3a' }}>{selectedOrder.cargo} · {selectedOrder.weight}</div>
            <div style={{ fontSize:11, color:'#8895a7', marginTop:4 }}>{selectedOrder.origin}</div>
            <div style={{ fontSize:11, color:'#c22040' }}>→ {selectedOrder.destination}</div>
          </div>}
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
            <TelBox label="Velocidad" value={selectedPos.speed + ' km/h'} color={selectedPos.speed > 90 ? '#ef4444' : '#162033'}/>
            <TelBox label="Rumbo" value={selectedPos.heading + '°'}/>
            <TelBox label="Latitud" value={selectedPos.lat.toFixed(4)} mono/>
            <TelBox label="Longitud" value={selectedPos.lng.toFixed(4)} mono/>
            <TelBox label="Combustible" value={selectedVehicle.fuel_level + '%'} color={selectedVehicle.fuel_level < 30 ? '#ef4444' : '#10b981'}/>
            <TelBox label="Ignición" value={selectedPos.ignition ? 'ON' : 'OFF'} color={selectedPos.ignition ? '#10b981' : '#ef4444'}/>
          </div>
          <div style={{ marginTop:12, fontSize:10, color:'#8895a7', ...S.mono }}>Actualizado: {selectedPos.updated}</div>
        </div>
      ) : (
        <div style={{ padding:18 }}>
          <div style={{ textAlign:'center', padding:'40px 0', color:'#8895a7' }}>
            <div style={{ fontSize:32, marginBottom:8 }}>📍</div>
            <div style={{ fontSize:13, fontWeight:600 }}>Selecciona un vehículo</div>
            <div style={{ fontSize:12, marginTop:4 }}>Haz clic en un marcador o placa</div>
          </div>
          {activeVehicles.map(v => {
            const pos = positions[v.id]
            const order = orders.find(o => o.vehicle_id === v.id && ['in_transit','dispatched'].includes(o.status))
            const driver = drivers.find(d => d.id === order?.driver_id)
            return <div key={v.id} onClick={() => flyTo(v.id)} style={{ padding:'12px 0', borderBottom:'1px solid #eff1f5', cursor:'pointer' }}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                <div>
                  <div style={{ fontSize:13, fontWeight:600, color:'#1e2a3a', ...S.mono }}>{v.plate}</div>
                  <div style={{ fontSize:11, color:'#8895a7' }}>{driver?.name || 'Sin asignar'}</div>
                </div>
                {pos && <span style={{ fontSize:12, fontWeight:700, color:pos.speed > 90 ? '#ef4444' : '#8b5cf6', ...S.mono }}>{pos.speed} km/h</span>}
              </div>
            </div>
          })}
        </div>
      )}
    </div>
  </div>
}

function TelBox({ label, value, color, mono }) {
  return <div style={{ background:'#f8f9fb', borderRadius:8, padding:'10px 12px', border:'1px solid #eff1f5' }}>
    <div style={{ fontSize:9, color:'#8895a7', textTransform:'uppercase', letterSpacing:1, marginBottom:4 }}>{label}</div>
    <div style={{ fontSize:15, fontWeight:700, color:color||'#162033', ...(mono ? S.mono : {}) }}>{value}</div>
  </div>
}

export default function AdminPage() {
  const [tab, setTab] = useState('dashboard')
  const [D, setD] = useState({ orders:[], drivers:[], vehicles:[], clients:[], geofences:[], trips:[], violations:[], alerts:[] })
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null)
  const [userName, setUserName] = useState('')
  const [users, setUsers] = useState([])
  const [userAction, setUserAction] = useState(null)
  const router = useRouter()
  const supabase = createClient()

  const fetchAll = useCallback(async () => {
    const [o,d,v,c,g,t,sv,a] = await Promise.all([
      supabase.from('orders').select('*').order('created_at', { ascending:false }),
      supabase.from('drivers').select('*').order('driver_code'),
      supabase.from('vehicles').select('*').order('vehicle_code'),
      supabase.from('clients').select('*').order('name'),
      supabase.from('geofences').select('*').order('name'),
      supabase.from('trips').select('*').order('start_time', { ascending:false }),
      supabase.from('speed_violations').select('*').order('occurred_at', { ascending:false }),
      supabase.from('alerts').select('*').order('created_at', { ascending:false }),
    ])
    setD({ orders:o.data||[], drivers:d.data||[], vehicles:v.data||[], clients:c.data||[],
           geofences:g.data||[], trips:t.data||[], violations:sv.data||[], alerts:a.data||[] })
    setLoading(false)
  }, [])

  useEffect(() => {
    fetchAll(); fetchUsers()
    supabase.auth.getUser().then(({ data }) => { if(data.user) setUserName(data.user.email) })
  }, [fetchAll])

  async function logout() { await supabase.auth.signOut(); router.push('/login'); router.refresh() }
  async function fetchUsers() {
    try {
      const res = await fetch("/api/create-user", { method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify({ action:"list" }) })
      const data = await res.json()
      if (data.users) setUsers(data.users)
    } catch(e) { console.error("Failed to fetch users:", e) }
  }
  async function updateRow(tbl, id, upd) { await supabase.from(tbl).update(upd).eq('id', id); fetchAll(); fetchUsers() }
  async function insertRow(tbl, row) { await supabase.from(tbl).insert(row); setModal(null); fetchAll(); fetchUsers() }
  async function deleteRow(tbl, id) { await supabase.from(tbl).delete().eq('id', id); fetchAll(); fetchUsers() }

  function fc(p) { return p>60?'#10b981':p>30?'#f59e0b':'#ef4444' }

  if (loading) return <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'100vh', background:'#f8f9fb', color:'#8895a7', fontSize:15, fontWeight:500 }}>Cargando sistema...</div>

  const drMap = Object.fromEntries(D.drivers.map(d => [d.id, d]))
  const vhMap = Object.fromEntries(D.vehicles.map(v => [v.id, v]))
  const activeOrders = D.orders.filter(o => ['in_transit','dispatched'].includes(o.status)).length
  const pendingOrders = D.orders.filter(o => o.status === 'pending').length
  const lowFuel = D.vehicles.filter(v => v.fuel_level < 30).length

  function renderTab() {
    switch(tab) {
      case 'dashboard': return <>
        <div style={S.statGrid}>
          {[
            { i:'🚛', n:activeOrders, c:'#8b5cf6', l:'Envíos Activos' },
            { i:'📋', n:pendingOrders, c:'#f59e0b', l:'Pendientes' },
            { i:'⛽', n:lowFuel, c:lowFuel?'#ef4444':'#10b981', l:'Combustible Bajo' },
            { i:'⚡', n:D.violations.length, c:'#ef4444', l:'Excesos Velocidad' },
          ].map((s,i) => <div key={i} style={S.statCard}>
            <div style={{ fontSize:26, marginBottom:8 }}>{s.i}</div>
            <div style={{ fontSize:32, fontWeight:800, color:s.c, letterSpacing:'-1px' }}>{s.n}</div>
            <div style={{ fontSize:12, color:'#8895a7', marginTop:6, fontWeight:600, textTransform:'uppercase', letterSpacing:'0.8px' }}>{s.l}</div>
          </div>)}
        </div>
        <div style={S.grid2}>
          <div style={S.card}><h3 style={{ margin:'0 0 16px', fontSize:15, fontWeight:700, color:'#162033' }}>Envíos Recientes</h3>
            {D.orders.slice(0,4).map(o => <div key={o.id} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'12px 0', borderBottom:'1px solid #eff1f5' }}>
              <div><div style={{ fontSize:13, fontWeight:600, color:'#1e2a3a' }}>{o.customer_name}</div><div style={{ fontSize:11, color:'#8895a7', ...S.mono }}>{o.order_code}</div></div>
              <Badge status={o.status}/>
            </div>)}
          </div>
          <div style={S.card}><h3 style={{ margin:'0 0 16px', fontSize:15, fontWeight:700, color:'#162033' }}>Niveles de Combustible</h3>
            {D.vehicles.map(v => <div key={v.id} style={{ padding:'10px 0', borderBottom:'1px solid #eff1f5' }}>
              <div style={{ display:'flex', justifyContent:'space-between', marginBottom:4 }}>
                <span style={{ fontSize:13, fontWeight:600, color:'#1e2a3a' }}>{v.plate} · {v.type}</span>
                <span style={{ fontSize:13, fontWeight:700, color:fc(v.fuel_level) }}>{v.fuel_level}%</span>
              </div>
              <div style={{ height:8, borderRadius:4, background:'#eef0f4', overflow:'hidden' }}><div style={S.fuelFill(v.fuel_level)}/></div>
            </div>)}
          </div>
        </div>
        <div style={{ ...S.card, marginTop:20 }}><h3 style={{ margin:'0 0 16px', fontSize:15, fontWeight:700, color:'#162033' }}>Alertas Recientes</h3>
          {D.alerts.slice(0,4).map(a => <div key={a.id} style={S.alert(a.color)}>
            <span style={{ fontSize:22, flexShrink:0 }}>{a.icon}</span>
            <div><div style={{ fontSize:14, fontWeight:600, color:'#1e2a3a' }}>{a.title}</div><div style={{ fontSize:12, color:'#8895a7', marginTop:2, ...S.mono }}>{a.subtitle}</div></div>
          </div>)}
        </div>
      </>

      case 'livemap': return <LiveMapTab vehicles={D.vehicles} drivers={D.drivers} orders={D.orders} geofences={D.geofences}/>

      case 'orders': return <div style={S.tWrap}><table style={S.table}><thead><tr>
        <th style={S.th}>Código</th><th style={S.th}>Cliente</th><th style={S.th}>Ruta</th><th style={S.th}>Carga</th><th style={S.th}>Estado</th><th style={S.th}>ETA</th><th style={S.th}>Acciones</th>
      </tr></thead><tbody>
        {D.orders.map(o => <tr key={o.id}>
          <td style={{...S.td,...S.mono}}>{o.order_code}</td>
          <td style={{...S.td,fontWeight:600}}>{o.customer_name}</td>
          <td style={S.td}><div style={{fontSize:12}}>{o.origin}</div><div style={{fontSize:11,color:'#8895a7'}}>→ {o.destination}</div></td>
          <td style={S.td}>{o.cargo} · {o.weight}</td>
          <td style={S.td}><Badge status={o.status}/></td>
          <td style={{...S.td,...S.mono}}>{o.eta}</td>
          <td style={S.td}><select style={S.sel} value={o.status} onChange={e => updateRow('orders', o.id, { status:e.target.value })}>
            {['pending','dispatched','in_transit','delivered','cancelled'].map(s => <option key={s} value={s}>{STATUS[s].l}</option>)}
          </select></td>
        </tr>)}
      </tbody></table></div>

      case 'drivers': return <div style={S.tWrap}><table style={S.table}><thead><tr>
        <th style={S.th}>Código</th><th style={S.th}>Nombre</th><th style={S.th}>Licencia</th><th style={S.th}>Teléfono</th><th style={S.th}>Estado</th><th style={S.th}>Rating</th><th style={S.th}>Acciones</th>
      </tr></thead><tbody>
        {D.drivers.map(d => <tr key={d.id}>
          <td style={{...S.td,...S.mono}}>{d.driver_code}</td>
          <td style={{...S.td,fontWeight:600}}>{d.name}</td>
          <td style={{...S.td,...S.mono}}>{d.license}</td>
          <td style={{...S.td,...S.mono}}>{d.phone}</td>
          <td style={S.td}><Badge status={d.status}/></td>
          <td style={S.td}><span style={{color:'#f59e0b',fontWeight:600}}>★ {d.rating}</span></td>
          <td style={S.td}><select style={S.sel} value={d.status} onChange={e => updateRow('drivers', d.id, { status:e.target.value })}>
            {['available','on_route','off_duty'].map(s => <option key={s} value={s}>{STATUS[s].l}</option>)}
          </select></td>
        </tr>)}
      </tbody></table></div>

      case 'vehicles': return <div style={S.tWrap}><table style={S.table}><thead><tr>
        <th style={S.th}>Código</th><th style={S.th}>Tipo</th><th style={S.th}>Placas</th><th style={S.th}>Capacidad</th><th style={S.th}>Combustible</th><th style={S.th}>Estado</th><th style={S.th}>Kilometraje</th>
      </tr></thead><tbody>
        {D.vehicles.map(v => <tr key={v.id}>
          <td style={{...S.td,...S.mono}}>{v.vehicle_code}</td>
          <td style={{...S.td,fontWeight:600}}>{v.type}</td>
          <td style={{...S.td,...S.mono}}>{v.plate}</td>
          <td style={S.td}>{v.capacity}</td>
          <td style={S.td}><div style={{display:'flex',alignItems:'center',gap:10,minWidth:140}}>
            <span style={{fontWeight:700,color:fc(v.fuel_level),minWidth:36}}>{v.fuel_level}%</span>
            <div style={{flex:1,height:8,borderRadius:4,background:'#eef0f4',overflow:'hidden'}}><div style={S.fuelFill(v.fuel_level)}/></div>
          </div></td>
          <td style={S.td}><Badge status={v.status}/></td>
          <td style={{...S.td,...S.mono}}>{v.mileage}</td>
        </tr>)}
      </tbody></table></div>

      case 'dispatch': {
        const pend = D.orders.filter(o => o.status === 'pending')
        const avD = D.drivers.filter(d => d.status === 'available')
        const avV = D.vehicles.filter(v => v.status === 'available')
        if (!pend.length) return <div style={S.card}><div style={{textAlign:'center',padding:40}}>
          <div style={{fontSize:40,marginBottom:12}}>✓</div>
          <div style={{fontSize:18,fontWeight:700,color:'#10b981'}}>Todo al día</div>
          <div style={{fontSize:13,color:'#8895a7',marginTop:4}}>No hay órdenes pendientes por despachar</div>
        </div></div>
        return pend.map(o => <DispatchCard key={o.id} order={o} drivers={avD} vehicles={avV} onDispatch={async (did,vid) => {
          await supabase.from('orders').update({ status:'dispatched', driver_id:did, vehicle_id:vid }).eq('id', o.id)
          await supabase.from('drivers').update({ status:'on_route' }).eq('id', did)
          await supabase.from('vehicles').update({ status:'in_use' }).eq('id', vid)
          fetchAll(); fetchUsers()
        }}/>)
      }

      case 'geofences': return D.geofences.length ? D.geofences.map(g => <div key={g.id} style={{...S.card,display:'flex',justifyContent:'space-between',alignItems:'center'}}>
        <div>
          <div style={{fontSize:15,fontWeight:700,color:'#162033'}}>{g.name}</div>
          <div style={{fontSize:12,color:'#8895a7',...S.mono,marginTop:4}}>{g.lat.toFixed(4)}, {g.lng.toFixed(4)} · Radio: {g.radius}m · Trigger: {g.trigger_type}</div>
        </div>
        <div style={{display:'flex',gap:8}}>
          <Badge status={g.active?'available':'off_duty'}/>
          <button style={{...S.btnS,padding:'8px 16px',fontSize:12}} onClick={() => updateRow('geofences', g.id, {active:!g.active})}>{g.active?'Desactivar':'Activar'}</button>
          <button style={{...S.btnS,padding:'8px 16px',fontSize:12,color:'#ef4444',borderColor:'rgba(239,68,68,0.2)'}} onClick={() => deleteRow('geofences', g.id)}>Eliminar</button>
        </div>
      </div>) : <div style={S.card}><p style={{textAlign:'center',color:'#8895a7',padding:40}}>Sin geocercas.</p></div>

      case 'trips': return <div style={S.tWrap}><table style={S.table}><thead><tr>
        <th style={S.th}>Viaje</th><th style={S.th}>Vehículo</th><th style={S.th}>Operador</th><th style={S.th}>Inicio</th><th style={S.th}>Fin</th><th style={S.th}>Dist</th><th style={S.th}>Vel Prom</th><th style={S.th}>Vel Máx</th><th style={S.th}>Combustible</th><th style={S.th}>Estado</th>
      </tr></thead><tbody>
        {D.trips.map(t => { const v=vhMap[t.vehicle_id],d=drMap[t.driver_id]; return <tr key={t.id}>
          <td style={{...S.td,...S.mono}}>{t.trip_code}</td>
          <td style={{...S.td,fontWeight:600}}>{v?.plate||'-'}</td>
          <td style={S.td}>{d?.name||'-'}</td>
          <td style={{...S.td,...S.mono,fontSize:11}}>{t.start_time?new Date(t.start_time).toLocaleString():'-'}</td>
          <td style={{...S.td,...S.mono,fontSize:11}}>{t.end_time?new Date(t.end_time).toLocaleString():'-'}</td>
          <td style={{...S.td,...S.mono}}>{t.distance}</td>
          <td style={{...S.td,...S.mono}}>{t.avg_speed}</td>
          <td style={{...S.td,...S.mono,color:parseInt(t.max_speed)>90?'#ef4444':'inherit'}}>{t.max_speed}</td>
          <td style={{...S.td,...S.mono}}>{t.fuel_used}</td>
          <td style={S.td}><Badge status={t.status}/></td>
        </tr>})}
      </tbody></table></div>

      case 'speed': {
        const sevC = { high:'#ef4444', medium:'#f59e0b', low:'#10b981' }
        return <>
          <div style={S.statGrid}>
            {['high','medium','low'].map(s => <div key={s} style={S.statCard}>
              <div style={{fontSize:32,fontWeight:800,color:sevC[s],letterSpacing:'-1px'}}>{D.violations.filter(v=>v.severity===s).length}</div>
              <div style={{fontSize:12,color:'#8895a7',marginTop:6,textTransform:'uppercase',fontWeight:600}}>Severidad {s==='high'?'Alta':s==='medium'?'Media':'Baja'}</div>
            </div>)}
          </div>
          <div style={S.tWrap}><table style={S.table}><thead><tr>
            <th style={S.th}>Vehículo</th><th style={S.th}>Operador</th><th style={S.th}>Velocidad</th><th style={S.th}>Límite</th><th style={S.th}>Exceso</th><th style={S.th}>Ubicación</th><th style={S.th}>Hora</th><th style={S.th}>Severidad</th>
          </tr></thead><tbody>
            {D.violations.map(v => { const vh=vhMap[v.vehicle_id],dr=drMap[v.driver_id]; return <tr key={v.id}>
              <td style={{...S.td,fontWeight:600}}>{vh?.plate||'-'}</td>
              <td style={S.td}>{dr?.name||'-'}</td>
              <td style={{...S.td,...S.mono,color:'#ef4444',fontWeight:700}}>{v.speed} km/h</td>
              <td style={{...S.td,...S.mono}}>{v.speed_limit} km/h</td>
              <td style={{...S.td,...S.mono,color:sevC[v.severity],fontWeight:700}}>+{v.speed-v.speed_limit}</td>
              <td style={S.td}>{v.location}</td>
              <td style={{...S.td,...S.mono,fontSize:11}}>{new Date(v.occurred_at).toLocaleString()}</td>
              <td style={S.td}><span style={{padding:'4px 12px',borderRadius:20,fontSize:11.5,fontWeight:600,...S.mono,color:sevC[v.severity],background:sevC[v.severity]+'10'}}>{v.severity==='high'?'ALTA':v.severity==='medium'?'MEDIA':'BAJA'}</span></td>
            </tr>})}
          </tbody></table></div>
        </>
      }

      case 'clients': return <div style={S.tWrap}><table style={S.table}><thead><tr>
        <th style={S.th}>ID</th><th style={S.th}>Empresa</th><th style={S.th}>Email</th><th style={S.th}>Teléfono</th><th style={S.th}>Órdenes</th>
      </tr></thead><tbody>
        {D.clients.map(c => <tr key={c.id}>
          <td style={{...S.td,...S.mono}}>{c.short_id}</td>
          <td style={{...S.td,fontWeight:600}}>{c.name}</td>
          <td style={{...S.td,...S.mono}}>{c.email}</td>
          <td style={{...S.td,...S.mono}}>{c.phone}</td>
          <td style={{...S.td,...S.mono}}>{D.orders.filter(o=>o.client_id===c.id).length}</td>
        </tr>)}
      </tbody></table></div>

      case 'alerts': return D.alerts.length ? D.alerts.map(a => <div key={a.id} style={S.alert(a.color)}>
        <span style={{fontSize:22,flexShrink:0}}>{a.icon}</span>
        <div><div style={{fontSize:14,fontWeight:600,color:'#1e2a3a'}}>{a.title}</div><div style={{fontSize:12,color:'#8895a7',marginTop:2,...S.mono}}>{a.subtitle}</div></div>
      </div>) : <p style={{color:'#8895a7',textAlign:'center',padding:40}}>Sin alertas</p>

      case 'users': {
        async function handleUserAction(actionType, userId, extra) {
          const body = { action: actionType, user_id: userId, ...extra }
          const res = await fetch('/api/create-user', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(body) })
          const data = await res.json()
          if (data.error) alert('Error: ' + data.error)
          else fetchUsers()
        }
        return <>
          <div style={{display:'flex',gap:16,marginBottom:24,flexWrap:'wrap'}}>
            {[
              { n:users.length, l:'Total Usuarios', c:'#3b82f6', i:'👤' },
              { n:users.filter(u=>u.role==='admin').length, l:'Administradores', c:'#c22040', i:'🔐' },
              { n:users.filter(u=>u.role==='client').length, l:'Clientes', c:'#10b981', i:'👥' },
              { n:users.filter(u=>u.banned).length, l:'Desactivados', c:'#ef4444', i:'🚫' },
            ].map((s,i) => <div key={i} style={S.statCard}><div style={{fontSize:20,marginBottom:6}}>{s.i}</div><div style={{fontSize:24,fontWeight:700,color:s.c}}>{s.n}</div><div style={{fontSize:11,color:'#8895a7',marginTop:4,textTransform:'uppercase',letterSpacing:1,fontWeight:600}}>{s.l}</div></div>)}
          </div>
          <div style={S.tWrap}><table style={S.table}><thead><tr>
            <th style={S.th}>Usuario</th><th style={S.th}>Email</th><th style={S.th}>Rol</th><th style={S.th}>Cliente</th><th style={S.th}>Último Acceso</th><th style={S.th}>Estado</th><th style={S.th}>Acciones</th>
          </tr></thead><tbody>
            {users.map(u => <tr key={u.id}>
              <td style={{...S.td,fontWeight:600}}>{u.full_name || '—'}</td>
              <td style={{...S.td,...S.mono,fontSize:12}}>{u.email}</td>
              <td style={S.td}><span style={{padding:'4px 12px',borderRadius:20,fontSize:11,fontWeight:600,...S.mono,color:u.role==='admin'?'#c22040':'#10b981',background:u.role==='admin'?'#c2204012':'#10b98112',border:`1px solid ${u.role==='admin'?'#c2204022':'#10b98122'}`}}>{u.role==='admin'?'Admin':'Cliente'}</span></td>
              <td style={S.td}>{u.client_name || '—'}</td>
              <td style={{...S.td,...S.mono,fontSize:12}}>{u.last_sign_in ? new Date(u.last_sign_in).toLocaleDateString('es-MX') : 'Nunca'}</td>
              <td style={S.td}><span style={{width:8,height:8,borderRadius:'50%',background:u.banned?'#ef4444':'#10b981',display:'inline-block',marginRight:6}}/>{u.banned?'Inactivo':'Activo'}</td>
              <td style={S.td}>
                <div style={{display:'flex',gap:6}}>
                  {u.role !== 'admin' && <>
                    <button onClick={() => { const pw = prompt('Nueva contraseña para ' + u.email + ':'); if(pw) handleUserAction('reset_password', u.id, { new_password: pw }) }} style={{padding:'4px 10px',borderRadius:6,border:'1px solid #e2e5eb',background:'#f8f9fb',fontSize:11,cursor:'pointer',color:'#5c6a7e'}}>🔑</button>
                    <button onClick={() => handleUserAction(u.banned?'enable':'disable', u.id)} style={{padding:'4px 10px',borderRadius:6,border:'1px solid #e2e5eb',background:'#f8f9fb',fontSize:11,cursor:'pointer',color:u.banned?'#10b981':'#ef4444'}}>{u.banned?'✓':'✕'}</button>
                  </>}
                </div>
              </td>
            </tr>)}
          </tbody></table></div>
        </>
      }

      default: return null
    }
  }

  function renderModal() {
    if (!modal) return null
    const forms = {
      orders: <AddOrder clients={D.clients} onSubmit={r => insertRow('orders', r)} onClose={() => setModal(null)}/>,
      drivers: <AddDriver onSubmit={r => insertRow('drivers', r)} onClose={() => setModal(null)}/>,
      vehicles: <AddVehicle onSubmit={r => insertRow('vehicles', r)} onClose={() => setModal(null)}/>,
      clients: <AddClient onSubmit={r => insertRow('clients', r)} onClose={() => setModal(null)}/>,
      geofences: <AddGeofence onSubmit={r => insertRow('geofences', r)} onClose={() => setModal(null)}/>,
      users: <AddUser clients={D.clients} onSubmit={async (userData) => { const res = await fetch('/api/create-user', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ action:'create', ...userData }) }); const data = await res.json(); if(data.error) alert('Error: '+data.error); else { fetchUsers(); setModal(null) } }} onClose={() => setModal(null)}/>,
    }
    const titles = { orders:'Nuevo Envío', drivers:'Agregar Operador', vehicles:'Agregar Vehículo', clients:'Agregar Cliente', geofences:'Agregar Geocerca', users:'Crear Usuario' }
    return <div style={S.overlay} onClick={() => setModal(null)}>
      <div style={S.modal} onClick={e => e.stopPropagation()}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:24}}>
          <div style={{fontSize:20,fontWeight:700,color:'#162033'}}>{titles[modal]}</div>
          <button onClick={() => setModal(null)} style={{background:'#f8f9fb',border:'1px solid #e2e5eb',color:'#8895a7',fontSize:18,cursor:'pointer',width:36,height:36,borderRadius:10,display:'flex',alignItems:'center',justifyContent:'center'}}>✕</button>
        </div>
        {forms[modal]}
      </div>
    </div>
  }

  const addBtns = { orders:'Envío', drivers:'Operador', vehicles:'Vehículo', clients:'Cliente', geofences:'Geocerca', users:'Usuario' }

  return <div style={S.app}>
    <div style={S.sidebar}>
      <div style={{padding:'24px 20px',borderBottom:'1px solid #e2e5eb',display:'flex',alignItems:'center',gap:12}}>
        <div style={S.logo}>PA</div>
        <div><div style={{fontSize:15,fontWeight:700,color:'#162033',letterSpacing:'-0.3px'}}>Proyecto Aduanal</div><div style={{fontSize:10,color:'#8895a7',letterSpacing:'0.5px',fontWeight:600}}>SISTEMA TMS</div></div>
      </div>
      <div style={{padding:'12px 10px',flex:1,overflowY:'auto'}}>
        {TABS.map(t => <button key={t.id} style={S.navBtn(tab===t.id)} onClick={() => setTab(t.id)}>
          <span style={{fontSize:16,flexShrink:0,opacity:tab===t.id?1:0.6}}>{t.i}</span><span>{t.l}</span>
        </button>)}
      </div>
      <div style={{padding:'16px 20px',borderTop:'1px solid #e2e5eb'}}>
        <div style={{fontSize:11,color:'#8895a7',marginBottom:8,...S.mono}}>{userName}</div>
        <button onClick={logout} style={{background:'none',border:'none',color:'#c22040',fontSize:13,cursor:'pointer',fontWeight:600,padding:0}}>Cerrar Sesión</button>
      </div>
    </div>
    <div style={tab === 'livemap' ? { flex:1, overflow:'hidden', padding:'24px 28px' } : S.main}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:tab==='livemap'?16:32,flexWrap:'wrap',gap:12}}>
        <div>
          <h1 style={{fontSize:26,fontWeight:800,letterSpacing:'-0.5px',color:'#162033'}}>{TABS.find(t=>t.id===tab)?.l}</h1>
          <p style={{marginTop:4,color:'#8895a7',fontSize:14}}>{tab==='livemap'?'Rastreo en tiempo real de la flota':'Gestión de operaciones de transporte'}</p>
        </div>
        <div style={{display:'flex',gap:8}}>
          {addBtns[tab] && <button style={S.btnP} onClick={() => setModal(tab)}>+ Agregar {addBtns[tab]}</button>}
        </div>
      </div>
      {renderTab()}
    </div>
    {renderModal()}
  </div>
}

function DispatchCard({ order, drivers, vehicles, onDispatch }) {
  const [did, setDid] = useState('')
  const [vid, setVid] = useState('')
  return <div style={{background:'#ffffff',border:'1px solid #e2e5eb',borderRadius:14,padding:24,marginBottom:20}}>
    <div style={{display:'flex',justifyContent:'space-between',marginBottom:16}}>
      <div>
        <span style={{fontFamily:"'SF Mono','Fira Code',monospace",color:'#8895a7',fontSize:13}}>{order.order_code}</span>
        <div style={{fontSize:18,fontWeight:700,marginTop:4,color:'#162033'}}>{order.customer_name}</div>
        <div style={{fontSize:13,color:'#5c6a7e',marginTop:4}}>{order.cargo} · {order.weight}</div>
      </div>
      <div style={{textAlign:'right'}}><div style={{fontSize:12,color:'#8895a7'}}>ETA</div><div style={{fontFamily:"'SF Mono','Fira Code',monospace",fontWeight:600,color:'#f59e0b'}}>{order.eta}</div></div>
    </div>
    <div style={{background:'#f8f9fb',borderRadius:10,padding:14,marginBottom:16,display:'flex',gap:24,border:'1px solid #eff1f5'}}>
      <div><div style={{fontSize:10,color:'#8895a7',textTransform:'uppercase',letterSpacing:1,marginBottom:4}}>Origen</div><div style={{fontSize:13,fontWeight:600,color:'#1e2a3a'}}>{order.origin}</div></div>
      <div style={{color:'#c22040',fontSize:20}}>→</div>
      <div><div style={{fontSize:10,color:'#8895a7',textTransform:'uppercase',letterSpacing:1,marginBottom:4}}>Destino</div><div style={{fontSize:13,fontWeight:600,color:'#1e2a3a'}}>{order.destination}</div></div>
    </div>
    <div style={{display:'flex',gap:16,alignItems:'flex-end',flexWrap:'wrap'}}>
      <div style={{flex:1,minWidth:180}}><FL label="Operador"><select style={{...S.inp,cursor:'pointer'}} value={did} onChange={e => setDid(e.target.value)}><option value="">Seleccionar...</option>{drivers.map(d => <option key={d.id} value={d.id}>{d.name} ({d.license})</option>)}</select></FL></div>
      <div style={{flex:1,minWidth:180}}><FL label="Vehículo"><select style={{...S.inp,cursor:'pointer'}} value={vid} onChange={e => setVid(e.target.value)}><option value="">Seleccionar...</option>{vehicles.map(v => <option key={v.id} value={v.id}>{v.type} - {v.plate} ({v.fuel_level}%)</option>)}</select></FL></div>
      <button style={{...S.btnP,whiteSpace:'nowrap'}} onClick={() => { if(!did||!vid) return alert('Selecciona operador y vehículo'); onDispatch(did,vid) }}>Despachar ▶</button>
    </div>
  </div>
}

function AddOrder({ clients, onSubmit, onClose }) {
  const [f, setF] = useState({ customer_name:'', client_id:'', origin:'', destination:'', cargo:'', weight:'', eta:'' })
  return <form onSubmit={e => { e.preventDefault(); onSubmit({ ...f, order_code:'ORD-'+String(Date.now()).slice(-4), status:'pending' }) }}>
    <FL label="Cliente"><input style={S.inp} value={f.customer_name} onChange={e => setF({...f, customer_name:e.target.value})} required/></FL>
    <FL label="Cuenta"><select style={{...S.inp,cursor:'pointer'}} value={f.client_id} onChange={e => setF({...f, client_id:e.target.value})} required><option value="">Vincular cuenta...</option>{clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></FL>
    <FL label="Origen"><input style={S.inp} value={f.origin} onChange={e => setF({...f, origin:e.target.value})} required/></FL>
    <FL label="Destino"><input style={S.inp} value={f.destination} onChange={e => setF({...f, destination:e.target.value})} required/></FL>
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
      <FL label="Carga"><input style={S.inp} value={f.cargo} onChange={e => setF({...f, cargo:e.target.value})}/></FL>
      <FL label="Peso"><input style={S.inp} value={f.weight} onChange={e => setF({...f, weight:e.target.value})}/></FL>
    </div>
    <FL label="ETA"><input style={S.inp} type="date" value={f.eta} onChange={e => setF({...f, eta:e.target.value})} required/></FL>
    <div style={{display:'flex',gap:12,justifyContent:'flex-end',marginTop:8}}><button type="button" style={S.btnS} onClick={onClose}>Cancelar</button><button type="submit" style={S.btnP}>Crear</button></div>
  </form>
}

function AddDriver({ onSubmit, onClose }) {
  const [f, setF] = useState({ name:'', license:'', phone:'' })
  return <form onSubmit={e => { e.preventDefault(); onSubmit({ ...f, driver_code:'DRV-'+String(Date.now()).slice(-4), status:'available', rating:0 }) }}>
    <FL label="Nombre"><input style={S.inp} value={f.name} onChange={e => setF({...f, name:e.target.value})} required/></FL>
    <FL label="Licencia"><select style={S.inp} value={f.license} onChange={e => setF({...f, license:e.target.value})} required><option value="">Seleccionar...</option><option>CDL-A</option><option>CDL-B</option><option>CDL-C</option></select></FL>
    <FL label="Teléfono"><input style={S.inp} value={f.phone} onChange={e => setF({...f, phone:e.target.value})} required/></FL>
    <div style={{display:'flex',gap:12,justifyContent:'flex-end',marginTop:8}}><button type="button" style={S.btnS} onClick={onClose}>Cancelar</button><button type="submit" style={S.btnP}>Agregar</button></div>
  </form>
}

function AddVehicle({ onSubmit, onClose }) {
  const [f, setF] = useState({ type:'', plate:'', capacity:'', fuel_level:100 })
  return <form onSubmit={e => { e.preventDefault(); onSubmit({ ...f, vehicle_code:'VH-'+String(Date.now()).slice(-4), status:'available', mileage:'0 km', last_service:new Date().toISOString().split('T')[0] }) }}>
    <FL label="Tipo"><select style={S.inp} value={f.type} onChange={e => setF({...f, type:e.target.value})} required><option value="">Seleccionar...</option><option>Semi Truck</option><option>Box Truck</option><option>Flatbed</option><option>Refrigerated Van</option><option>Cargo Van</option></select></FL>
    <FL label="Placas"><input style={S.inp} value={f.plate} onChange={e => setF({...f, plate:e.target.value})} required/></FL>
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
      <FL label="Capacidad"><input style={S.inp} value={f.capacity} onChange={e => setF({...f, capacity:e.target.value})}/></FL>
      <FL label="Combustible %"><input style={S.inp} type="number" min="0" max="100" value={f.fuel_level} onChange={e => setF({...f, fuel_level:parseInt(e.target.value)||0})}/></FL>
    </div>
    <div style={{display:'flex',gap:12,justifyContent:'flex-end',marginTop:8}}><button type="button" style={S.btnS} onClick={onClose}>Cancelar</button><button type="submit" style={S.btnP}>Agregar</button></div>
  </form>
}

function AddClient({ onSubmit, onClose }) {
  const [f, setF] = useState({ name:'', short_id:'', email:'', phone:'' })
  return <form onSubmit={e => { e.preventDefault(); onSubmit(f) }}>
    <FL label="Empresa"><input style={S.inp} value={f.name} onChange={e => setF({...f, name:e.target.value})} required/></FL>
    <FL label="ID Corto"><input style={S.inp} value={f.short_id} onChange={e => setF({...f, short_id:e.target.value.toLowerCase().replace(/\s/g,'')})} required/></FL>
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
      <FL label="Email"><input style={S.inp} type="email" value={f.email} onChange={e => setF({...f, email:e.target.value})}/></FL>
      <FL label="Teléfono"><input style={S.inp} value={f.phone} onChange={e => setF({...f, phone:e.target.value})}/></FL>
    </div>
    <div style={{display:'flex',gap:12,justifyContent:'flex-end',marginTop:8}}><button type="button" style={S.btnS} onClick={onClose}>Cancelar</button><button type="submit" style={S.btnP}>Agregar</button></div>
  </form>
}

function AddGeofence({ onSubmit, onClose }) {
  const [f, setF] = useState({ name:'', lat:'', lng:'', radius:500, trigger_type:'both' })
  return <form onSubmit={e => { e.preventDefault(); onSubmit({ ...f, lat:parseFloat(f.lat), lng:parseFloat(f.lng), radius:parseInt(f.radius), active:true }) }}>
    <FL label="Nombre de Zona"><input style={S.inp} value={f.name} onChange={e => setF({...f, name:e.target.value})} required/></FL>
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
      <FL label="Latitud"><input style={S.inp} type="number" step="any" value={f.lat} onChange={e => setF({...f, lat:e.target.value})} required/></FL>
      <FL label="Longitud"><input style={S.inp} type="number" step="any" value={f.lng} onChange={e => setF({...f, lng:e.target.value})} required/></FL>
    </div>
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
      <FL label="Radio (metros)"><input style={S.inp} type="number" value={f.radius} onChange={e => setF({...f, radius:e.target.value})}/></FL>
      <FL label="Trigger"><select style={S.inp} value={f.trigger_type} onChange={e => setF({...f, trigger_type:e.target.value})}><option value="enter">Entrada</option><option value="exit">Salida</option><option value="both">Ambos</option></select></FL>
    </div>
    <div style={{display:'flex',gap:12,justifyContent:'flex-end',marginTop:8}}><button type="button" style={S.btnS} onClick={onClose}>Cancelar</button><button type="submit" style={S.btnP}>Agregar</button></div>
  </form>
}

function AddUser({ clients, onSubmit, onClose }) {
  const [f, setF] = useState({ full_name:'', email:'', password:'', role:'client', client_id:'' })
  const [genPass, setGenPass] = useState('')
  function generatePassword() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'
    const pw = Array.from({length:10}, () => chars[Math.floor(Math.random()*chars.length)]).join('')
    setGenPass(pw)
    setF(prev => ({...prev, password: pw}))
  }
  return <form onSubmit={e => { e.preventDefault(); if(!f.password||f.password.length<6) return alert('La contraseña debe tener mínimo 6 caracteres'); onSubmit(f) }}>
    <FL label="Nombre Completo"><input style={S.inp} value={f.full_name} onChange={e => setF({...f, full_name:e.target.value})} required placeholder="Ej: Juan Pérez"/></FL>
    <FL label="Email"><input style={S.inp} type="email" value={f.email} onChange={e => setF({...f, email:e.target.value})} required placeholder="email@empresa.com"/></FL>
    <FL label="Contraseña">
      <div style={{display:'flex',gap:8}}>
        <input style={{...S.inp,flex:1}} type="text" value={f.password} onChange={e => setF({...f, password:e.target.value})} required placeholder="Mínimo 6 caracteres"/>
        <button type="button" onClick={generatePassword} style={{padding:'10px 16px',background:'#f8f9fb',border:'1px solid #e2e5eb',borderRadius:10,fontSize:12,cursor:'pointer',whiteSpace:'nowrap',fontWeight:600,color:'#5c6a7e'}}>Generar</button>
      </div>
      {genPass && <div style={{marginTop:6,padding:'8px 12px',background:'#f0fdf4',border:'1px solid #bbf7d0',borderRadius:8,fontSize:12,fontFamily:"'SF Mono','Fira Code',monospace",color:'#166534'}}>Contraseña: {genPass} — Guárdala para enviar al cliente</div>}
    </FL>
    <FL label="Rol">
      <select style={{...S.inp,cursor:'pointer'}} value={f.role} onChange={e => setF({...f, role:e.target.value})}>
        <option value="client">Cliente</option>
        <option value="admin">Administrador</option>
      </select>
    </FL>
    {f.role === 'client' && <FL label="Vincular a Cliente">
      <select style={{...S.inp,cursor:'pointer'}} value={f.client_id} onChange={e => setF({...f, client_id:e.target.value})} required>
        <option value="">Seleccionar empresa...</option>
        {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
    </FL>}
    <div style={{background:'#fef9c3',border:'1px solid #fde047',borderRadius:10,padding:'12px 16px',marginBottom:16,fontSize:12,color:'#854d0e',lineHeight:1.5}}>
      ⚠️ Al crear el usuario, recibirá acceso inmediato al portal. Asegúrate de enviarle sus credenciales.
    </div>
    <div style={{display:'flex',gap:12,justifyContent:'flex-end',marginTop:8}}><button type="button" style={S.btnS} onClick={onClose}>Cancelar</button><button type="submit" style={S.btnP}>Crear Usuario</button></div>
  </form>
}
