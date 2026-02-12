'use client'
import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'

// ════════════════════════════════════════════════════
// STYLES — PA Light Theme
// ════════════════════════════════════════════════════
const S = {
  app: { display:'flex', height:'100vh', background:'#f8f9fb', color:'#1e2a3a' },
  sidebar: { width:250, background:'#ffffff', borderRight:'1px solid #e2e5eb', display:'flex', flexDirection:'column', flexShrink:0 },
  logo: { width:40, height:40, borderRadius:12, background:'#162033', display:'flex', alignItems:'center', justifyContent:'center', fontSize:18, fontWeight:800, color:'#ffffff', flexShrink:0, letterSpacing:'-0.5px' },
  navBtn: (a) => ({ display:'flex', alignItems:'center', gap:14, width:'100%', padding:'12px 16px', background:a?'#fdf2f4':'transparent', border:a?'1px solid rgba(194,32,64,0.12)':'1px solid transparent', borderRadius:12, color:a?'#c22040':'#5c6a7e', fontSize:14, fontWeight:a?600:500, cursor:'pointer', marginBottom:4, transition:'all 0.15s' }),
  main: { flex:1, overflow:'auto', padding:'32px 40px' },
  btnP: { padding:'12px 28px', background:'#c22040', border:'none', borderRadius:12, color:'#ffffff', fontSize:14, fontWeight:700, cursor:'pointer', transition:'background 0.15s' },
  btnS: { padding:'12px 28px', background:'#f8f9fb', border:'1px solid #e2e5eb', borderRadius:12, color:'#1e2a3a', fontSize:14, fontWeight:600, cursor:'pointer' },
  card: { background:'#ffffff', border:'1px solid #e2e5eb', borderRadius:16, padding:24, marginBottom:20, boxShadow:'0 1px 3px rgba(0,0,0,0.03)' },
  statGrid: { display:'flex', gap:16, flexWrap:'wrap', marginBottom:32 },
  statCard: { background:'#ffffff', border:'1px solid #e2e5eb', borderRadius:16, padding:'24px 28px', flex:1, minWidth:180, boxShadow:'0 1px 3px rgba(0,0,0,0.03)' },
  grid2: { display:'grid', gridTemplateColumns:'1fr 1fr', gap:20 },
  tWrap: { background:'#ffffff', border:'1px solid #e2e5eb', borderRadius:16, overflow:'auto', boxShadow:'0 1px 3px rgba(0,0,0,0.03)' },
  table: { width:'100%', borderCollapse:'collapse' },
  th: { padding:'14px 20px', textAlign:'left', fontSize:11, fontWeight:600, color:'#8895a7', textTransform:'uppercase', letterSpacing:'1.2px', borderBottom:'1px solid #e2e5eb', background:'#f8f9fb', fontFamily:"'SF Mono','Fira Code',monospace", whiteSpace:'nowrap' },
  td: { padding:'14px 20px', fontSize:13, borderBottom:'1px solid #eff1f5', color:'#1e2a3a' },
  mono: { fontFamily:"'SF Mono','Fira Code','Roboto Mono',monospace" },
  sel: { padding:'6px 10px', background:'#f8f9fb', border:'1px solid #e2e5eb', borderRadius:8, color:'#1e2a3a', fontSize:12, fontFamily:"'SF Mono','Fira Code',monospace", outline:'none', cursor:'pointer' },
  inp: { width:'100%', padding:'12px 16px', background:'#f8f9fb', border:'1px solid #e2e5eb', borderRadius:10, color:'#1e2a3a', fontSize:14, fontFamily:'inherit', outline:'none', transition:'border-color 0.15s' },
  overlay: { position:'fixed', inset:0, background:'rgba(22,32,51,0.4)', backdropFilter:'blur(8px)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1000 },
  modal: { background:'#ffffff', border:'1px solid #e2e5eb', borderRadius:20, padding:32, width:'100%', maxWidth:520, maxHeight:'85vh', overflow:'auto', boxShadow:'0 24px 48px rgba(0,0,0,0.12)' },
  fuelFill: (p) => ({ height:8, borderRadius:4, width:`${p}%`, background:p>60?'#1a8a5c':p>30?'#f59e0b':'#ef4444', transition:'width 0.5s' }),
  alert: (c) => ({ background:'#ffffff', borderLeft:`3px solid ${c}`, borderRadius:'0 14px 14px 0', border:'1px solid #e2e5eb', borderLeftColor:c, padding:'16px 20px', marginBottom:10, display:'flex', alignItems:'center', gap:16 }),
}

const STATUS = {
  pending:{ l:'Pendiente',c:'#f59e0b' }, dispatched:{ l:'Despachado',c:'#3b82f6' },
  in_transit:{ l:'En Tránsito',c:'#8b5cf6' }, delivered:{ l:'Entregado',c:'#1a8a5c' },
  cancelled:{ l:'Cancelado',c:'#ef4444' }, available:{ l:'Disponible',c:'#1a8a5c' },
  on_route:{ l:'En Ruta',c:'#8b5cf6' }, off_duty:{ l:'Fuera de Servicio',c:'#8895a7' },
  in_use:{ l:'En Uso',c:'#3b82f6' }, maintenance:{ l:'Mantenimiento',c:'#f59e0b' },
  completed:{ l:'Completado',c:'#1a8a5c' }, in_progress:{ l:'En Progreso',c:'#8b5cf6' },
}

function Badge({ status }) {
  const s = STATUS[status] || { l:status, c:'#8895a7' }
  return <span style={{ display:'inline-flex', alignItems:'center', gap:6, padding:'4px 12px', borderRadius:20, fontSize:12, fontWeight:600, ...S.mono, color:s.c, background:`${s.c}12`, border:`1px solid ${s.c}22` }}>
    <span style={{ width:6, height:6, borderRadius:'50%', background:s.c }}/>{s.l}
  </span>
}

function FL({ label, children }) {
  return <div style={{ marginBottom:16 }}><label style={{ display:'block', fontSize:11, color:'#8895a7', textTransform:'uppercase', letterSpacing:1, marginBottom:6, fontWeight:600 }}>{label}</label>{children}</div>
}

const TABS = [
  { id:'dashboard', l:'Dashboard', i:'⬡' }, { id:'orders', l:'Envíos', i:'⬢' },
  { id:'drivers', l:'Operadores', i:'◎' }, { id:'vehicles', l:'Flotilla', i:'◈' },
  { id:'dispatch', l:'Despacho', i:'▣' }, { id:'geofences', l:'Geocercas', i:'⊡' },
  { id:'trips', l:'Viajes', i:'↺' }, { id:'speed', l:'Velocidad', i:'⚡' },
  { id:'clients', l:'Clientes', i:'👥' }, { id:'alerts', l:'Alertas', i:'🔔' },
]

// ════════════════════════════════════════════════════
// ADMIN PAGE
// ════════════════════════════════════════════════════
export default function AdminPage() {
  const [tab, setTab] = useState('dashboard')
  const [D, setD] = useState({ orders:[], drivers:[], vehicles:[], clients:[], geofences:[], trips:[], violations:[], alerts:[] })
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null)
  const [userName, setUserName] = useState('')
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
    fetchAll()
    supabase.auth.getUser().then(({ data }) => { if(data.user) setUserName(data.user.email) })
  }, [fetchAll])

  async function logout() { await supabase.auth.signOut(); router.push('/login'); router.refresh() }
  async function updateRow(tbl, id, upd) { await supabase.from(tbl).update(upd).eq('id', id); fetchAll() }
  async function insertRow(tbl, row) { await supabase.from(tbl).insert(row); setModal(null); fetchAll() }
  async function deleteRow(tbl, id) { await supabase.from(tbl).delete().eq('id', id); fetchAll() }

  function fc(p) { return p>60?'#1a8a5c':p>30?'#f59e0b':'#ef4444' }

  if (loading) return <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'100vh', background:'#f8f9fb', color:'#8895a7' }}>Cargando sistema...</div>

  const drMap = Object.fromEntries(D.drivers.map(d => [d.id, d]))
  const vhMap = Object.fromEntries(D.vehicles.map(v => [v.id, v]))
  const activeOrders = D.orders.filter(o => ['in_transit','dispatched'].includes(o.status)).length
  const pendingOrders = D.orders.filter(o => o.status === 'pending').length
  const lowFuel = D.vehicles.filter(v => v.fuel_level < 30).length

  // ── TAB CONTENT ────────────────────────────────────
  function renderTab() {
    switch(tab) {
      case 'dashboard': return <>
        <div style={S.statGrid}>
          {[
            { i:'🚛', n:activeOrders, c:'#8b5cf6', l:'Envíos Activos' },
            { i:'📋', n:pendingOrders, c:'#f59e0b', l:'Órdenes Pendientes' },
            { i:'⛽', n:lowFuel, c:lowFuel?'#ef4444':'#1a8a5c', l:'Alertas Combustible' },
            { i:'⚡', n:D.violations.length, c:'#ef4444', l:'Excesos de Velocidad' },
          ].map((s,i) => <div key={i} style={S.statCard}>
            <div style={{ fontSize:28, marginBottom:8 }}>{s.i}</div>
            <div style={{ fontSize:32, fontWeight:700, color:s.c }}>{s.n}</div>
            <div style={{ fontSize:12, color:'#8895a7', marginTop:6, fontWeight:600, textTransform:'uppercase', letterSpacing:'1.2px' }}>{s.l}</div>
          </div>)}
        </div>
        <div style={S.grid2}>
          <div style={S.card}><h3 style={{ margin:'0 0 16px', fontSize:16, fontWeight:700, color:'#162033' }}>Envíos Recientes</h3>
            {D.orders.slice(0,4).map(o => <div key={o.id} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'12px 0', borderBottom:'1px solid #eff1f5' }}>
              <div><div style={{ fontSize:13, fontWeight:600, color:'#1e2a3a' }}>{o.customer_name}</div><div style={{ fontSize:11, color:'#8895a7', ...S.mono }}>{o.order_code}</div></div>
              <Badge status={o.status}/>
            </div>)}
          </div>
          <div style={S.card}><h3 style={{ margin:'0 0 16px', fontSize:16, fontWeight:700, color:'#162033' }}>Nivel de Combustible</h3>
            {D.vehicles.map(v => <div key={v.id} style={{ padding:'10px 0', borderBottom:'1px solid #eff1f5' }}>
              <div style={{ display:'flex', justifyContent:'space-between', marginBottom:4 }}>
                <span style={{ fontSize:13, fontWeight:600, color:'#1e2a3a' }}>{v.plate} · {v.type}</span>
                <span style={{ fontSize:13, fontWeight:700, color:fc(v.fuel_level) }}>{v.fuel_level}%</span>
              </div>
              <div style={{ height:8, borderRadius:4, background:'#eef0f4', overflow:'hidden' }}>
                <div style={S.fuelFill(v.fuel_level)}/>
              </div>
            </div>)}
          </div>
        </div>
        <div style={{ ...S.card, marginTop:20 }}><h3 style={{ margin:'0 0 16px', fontSize:16, fontWeight:700, color:'#162033' }}>Alertas Recientes</h3>
          {D.alerts.slice(0,4).map(a => <div key={a.id} style={S.alert(a.color)}>
            <span style={{ fontSize:24, flexShrink:0 }}>{a.icon}</span>
            <div><div style={{ fontSize:14, fontWeight:600, color:'#1e2a3a' }}>{a.title}</div><div style={{ fontSize:12, color:'#8895a7', marginTop:2, ...S.mono }}>{a.subtitle}</div></div>
          </div>)}
        </div>
      </>

      case 'orders': return <div style={S.tWrap}><table style={S.table}><thead><tr>
        <th style={S.th}>Código</th><th style={S.th}>Cliente</th><th style={S.th}>Ruta</th><th style={S.th}>Carga</th><th style={S.th}>Estatus</th><th style={S.th}>ETA</th><th style={S.th}>Acciones</th>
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
        <th style={S.th}>Código</th><th style={S.th}>Nombre</th><th style={S.th}>Licencia</th><th style={S.th}>Teléfono</th><th style={S.th}>Estatus</th><th style={S.th}>Rating</th><th style={S.th}>Acciones</th>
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
        <th style={S.th}>Código</th><th style={S.th}>Tipo</th><th style={S.th}>Placa</th><th style={S.th}>Capacidad</th><th style={S.th}>Combustible</th><th style={S.th}>Estatus</th><th style={S.th}>Kilometraje</th>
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
          <div style={{fontSize:18,fontWeight:700,color:'#1a8a5c'}}>Todo al día</div>
          <div style={{fontSize:13,color:'#8895a7',marginTop:4}}>No hay órdenes pendientes por despachar</div>
        </div></div>
        return pend.map(o => <DispatchCard key={o.id} order={o} drivers={avD} vehicles={avV} onDispatch={async (did,vid) => {
          await supabase.from('orders').update({ status:'dispatched', driver_id:did, vehicle_id:vid }).eq('id', o.id)
          await supabase.from('drivers').update({ status:'on_route' }).eq('id', did)
          await supabase.from('vehicles').update({ status:'in_use' }).eq('id', vid)
          fetchAll()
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
      </div>) : <div style={S.card}><p style={{textAlign:'center',color:'#8895a7',padding:40}}>Sin geocercas. Click en "+ Agregar Geocerca" para crear una.</p></div>

      case 'trips': return <div style={S.tWrap}><table style={S.table}><thead><tr>
        <th style={S.th}>Viaje</th><th style={S.th}>Vehículo</th><th style={S.th}>Operador</th><th style={S.th}>Inicio</th><th style={S.th}>Fin</th><th style={S.th}>Dist</th><th style={S.th}>Vel Prom</th><th style={S.th}>Vel Max</th><th style={S.th}>Comb</th><th style={S.th}>Estatus</th>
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
        const sevC = { high:'#ef4444', medium:'#f59e0b', low:'#1a8a5c' }
        return <>
          <div style={S.statGrid}>
            {['high','medium','low'].map(s => <div key={s} style={S.statCard}>
              <div style={{fontSize:32,fontWeight:700,color:sevC[s]}}>{D.violations.filter(v=>v.severity===s).length}</div>
              <div style={{fontSize:12,color:'#8895a7',marginTop:6,textTransform:'uppercase',fontWeight:600}}>{s==='high'?'Alta':s==='medium'?'Media':'Baja'} severidad</div>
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
              <td style={S.td}><span style={{padding:'4px 12px',borderRadius:20,fontSize:12,fontWeight:600,...S.mono,color:sevC[v.severity],background:`${sevC[v.severity]}12`}}>{v.severity==='high'?'ALTA':v.severity==='medium'?'MEDIA':'BAJA'}</span></td>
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
        <span style={{fontSize:24,flexShrink:0}}>{a.icon}</span>
        <div><div style={{fontSize:14,fontWeight:600,color:'#1e2a3a'}}>{a.title}</div><div style={{fontSize:12,color:'#8895a7',marginTop:2,...S.mono}}>{a.subtitle}</div></div>
      </div>) : <p style={{color:'#8895a7',textAlign:'center',padding:40}}>Sin alertas</p>

      default: return null
    }
  }

  // ── MODAL FORMS ────────────────────────────────────
  function renderModal() {
    if (!modal) return null
    const forms = {
      orders: <AddOrder clients={D.clients} onSubmit={r => insertRow('orders', r)} onClose={() => setModal(null)}/>,
      drivers: <AddDriver onSubmit={r => insertRow('drivers', r)} onClose={() => setModal(null)}/>,
      vehicles: <AddVehicle onSubmit={r => insertRow('vehicles', r)} onClose={() => setModal(null)}/>,
      clients: <AddClient onSubmit={r => insertRow('clients', r)} onClose={() => setModal(null)}/>,
      geofences: <AddGeofence onSubmit={r => insertRow('geofences', r)} onClose={() => setModal(null)}/>,
    }
    const titles = { orders:'Nuevo Envío', drivers:'Agregar Operador', vehicles:'Agregar Vehículo', clients:'Agregar Cliente', geofences:'Agregar Geocerca' }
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

  const addBtns = { orders:'Envío', drivers:'Operador', vehicles:'Vehículo', clients:'Cliente', geofences:'Geocerca' }

  return <div style={S.app}>
    <div style={S.sidebar}>
      <div style={{padding:'28px 24px',borderBottom:'1px solid #e2e5eb',display:'flex',alignItems:'center',gap:12}}>
        <div style={S.logo}>PA</div>
        <div><div style={{fontSize:16,fontWeight:700,color:'#162033'}}>Proyecto Aduanal</div><div style={{fontSize:10,color:'#8895a7',letterSpacing:1,fontWeight:600}}>SISTEMA DE TRANSPORTE</div></div>
      </div>
      <div style={{padding:'16px 12px',flex:1,overflowY:'auto'}}>
        {TABS.map(t => <button key={t.id} style={S.navBtn(tab===t.id)} onClick={() => setTab(t.id)}>
          <span style={{fontSize:18,flexShrink:0}}>{t.i}</span><span>{t.l}</span>
        </button>)}
      </div>
      <div style={{padding:'16px 20px',borderTop:'1px solid #e2e5eb'}}>
        <div style={{fontSize:11,color:'#8895a7',marginBottom:8,...S.mono}}>{userName}</div>
        <button onClick={logout} style={{background:'none',border:'none',color:'#c22040',fontSize:13,cursor:'pointer',fontWeight:600,padding:0}}>Cerrar Sesión</button>
      </div>
    </div>

    <div style={S.main}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:32,flexWrap:'wrap',gap:12}}>
        <div>
          <h1 style={{fontSize:28,fontWeight:800,letterSpacing:'-0.5px',color:'#162033'}}>{TABS.find(t=>t.id===tab)?.l}</h1>
          <p style={{marginTop:4,color:'#8895a7',fontSize:14}}>Administra tus operaciones de transporte</p>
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

// ════════════════════════════════════════════════════
// DISPATCH CARD
// ════════════════════════════════════════════════════
function DispatchCard({ order, drivers, vehicles, onDispatch }) {
  const [did, setDid] = useState('')
  const [vid, setVid] = useState('')
  return <div style={{background:'#ffffff',border:'1px solid #e2e5eb',borderRadius:16,padding:24,marginBottom:20,boxShadow:'0 1px 3px rgba(0,0,0,0.03)'}}>
    <div style={{display:'flex',justifyContent:'space-between',marginBottom:16}}>
      <div>
        <span style={{...{fontFamily:"'SF Mono','Fira Code',monospace"},color:'#8895a7',fontSize:13}}>{order.order_code}</span>
        <div style={{fontSize:18,fontWeight:700,marginTop:4,color:'#162033'}}>{order.customer_name}</div>
        <div style={{fontSize:13,color:'#5c6a7e',marginTop:4}}>{order.cargo} · {order.weight}</div>
      </div>
      <div style={{textAlign:'right'}}><div style={{fontSize:12,color:'#8895a7'}}>ETA</div><div style={{fontFamily:"'SF Mono','Fira Code',monospace",fontWeight:600,color:'#f59e0b'}}>{order.eta}</div></div>
    </div>
    <div style={{background:'#f8f9fb',borderRadius:12,padding:16,marginBottom:16,display:'flex',gap:24,border:'1px solid #eff1f5'}}>
      <div><div style={{fontSize:10,color:'#8895a7',textTransform:'uppercase',letterSpacing:1,marginBottom:4}}>Origen</div><div style={{fontSize:13,fontWeight:600,color:'#1e2a3a'}}>{order.origin}</div></div>
      <div style={{color:'#c22040',fontSize:20}}>→</div>
      <div><div style={{fontSize:10,color:'#8895a7',textTransform:'uppercase',letterSpacing:1,marginBottom:4}}>Destino</div><div style={{fontSize:13,fontWeight:600,color:'#1e2a3a'}}>{order.destination}</div></div>
    </div>
    <div style={{display:'flex',gap:16,alignItems:'flex-end',flexWrap:'wrap'}}>
      <div style={{flex:1,minWidth:180}}><FL label="Operador"><select style={{...S.inp,cursor:'pointer'}} value={did} onChange={e => setDid(e.target.value)}><option value="">Seleccionar operador...</option>{drivers.map(d => <option key={d.id} value={d.id}>{d.name} ({d.license})</option>)}</select></FL></div>
      <div style={{flex:1,minWidth:180}}><FL label="Vehículo"><select style={{...S.inp,cursor:'pointer'}} value={vid} onChange={e => setVid(e.target.value)}><option value="">Seleccionar vehículo...</option>{vehicles.map(v => <option key={v.id} value={v.id}>{v.type} - {v.plate} ({v.fuel_level}%)</option>)}</select></FL></div>
      <button style={{...S.btnP,whiteSpace:'nowrap'}} onClick={() => { if(!did||!vid) return alert('Selecciona operador y vehículo'); onDispatch(did,vid) }}>Despachar ▶</button>
    </div>
  </div>
}

// ════════════════════════════════════════════════════
// ADD FORMS
// ════════════════════════════════════════════════════
function AddOrder({ clients, onSubmit, onClose }) {
  const [f, setF] = useState({ customer_name:'', client_id:'', origin:'', destination:'', cargo:'', weight:'', eta:'' })
  return <form onSubmit={e => { e.preventDefault(); onSubmit({ ...f, order_code:`ORD-${String(Date.now()).slice(-4)}`, status:'pending' }) }}>
    <FL label="Cliente"><input style={S.inp} value={f.customer_name} onChange={e => setF({...f, customer_name:e.target.value})} required/></FL>
    <FL label="Empresa"><select style={{...S.inp,cursor:'pointer'}} value={f.client_id} onChange={e => setF({...f, client_id:e.target.value})} required><option value="">Vincular a cliente...</option>{clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></FL>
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
  return <form onSubmit={e => { e.preventDefault(); onSubmit({ ...f, driver_code:`DRV-${String(Date.now()).slice(-4)}`, status:'available', rating:0 }) }}>
    <FL label="Nombre"><input style={S.inp} value={f.name} onChange={e => setF({...f, name:e.target.value})} required/></FL>
    <FL label="Licencia"><select style={{...S.inp}} value={f.license} onChange={e => setF({...f, license:e.target.value})} required><option value="">Seleccionar...</option><option>CDL-A</option><option>CDL-B</option><option>CDL-C</option></select></FL>
    <FL label="Teléfono"><input style={S.inp} value={f.phone} onChange={e => setF({...f, phone:e.target.value})} required/></FL>
    <div style={{display:'flex',gap:12,justifyContent:'flex-end',marginTop:8}}><button type="button" style={S.btnS} onClick={onClose}>Cancelar</button><button type="submit" style={S.btnP}>Agregar Operador</button></div>
  </form>
}

function AddVehicle({ onSubmit, onClose }) {
  const [f, setF] = useState({ type:'', plate:'', capacity:'', fuel_level:100 })
  return <form onSubmit={e => { e.preventDefault(); onSubmit({ ...f, vehicle_code:`VH-${String(Date.now()).slice(-4)}`, status:'available', mileage:'0 km', last_service:new Date().toISOString().split('T')[0] }) }}>
    <FL label="Tipo"><select style={S.inp} value={f.type} onChange={e => setF({...f, type:e.target.value})} required><option value="">Seleccionar...</option><option>Semi Truck</option><option>Box Truck</option><option>Flatbed</option><option>Refrigerated Van</option><option>Cargo Van</option></select></FL>
    <FL label="Placa"><input style={S.inp} value={f.plate} onChange={e => setF({...f, plate:e.target.value})} required/></FL>
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
      <FL label="Capacidad"><input style={S.inp} value={f.capacity} onChange={e => setF({...f, capacity:e.target.value})}/></FL>
      <FL label="Combustible %"><input style={S.inp} type="number" min="0" max="100" value={f.fuel_level} onChange={e => setF({...f, fuel_level:parseInt(e.target.value)||0})}/></FL>
    </div>
    <div style={{display:'flex',gap:12,justifyContent:'flex-end',marginTop:8}}><button type="button" style={S.btnS} onClick={onClose}>Cancelar</button><button type="submit" style={S.btnP}>Agregar Vehículo</button></div>
  </form>
}

function AddClient({ onSubmit, onClose }) {
  const [f, setF] = useState({ name:'', short_id:'', email:'', phone:'' })
  return <form onSubmit={e => { e.preventDefault(); onSubmit(f) }}>
    <FL label="Empresa"><input style={S.inp} value={f.name} onChange={e => setF({...f, name:e.target.value})} required/></FL>
    <FL label="ID Corto (minúsculas, sin espacios)"><input style={S.inp} value={f.short_id} onChange={e => setF({...f, short_id:e.target.value.toLowerCase().replace(/\s/g,'')})} required/></FL>
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
      <FL label="Email"><input style={S.inp} type="email" value={f.email} onChange={e => setF({...f, email:e.target.value})}/></FL>
      <FL label="Teléfono"><input style={S.inp} value={f.phone} onChange={e => setF({...f, phone:e.target.value})}/></FL>
    </div>
    <div style={{display:'flex',gap:12,justifyContent:'flex-end',marginTop:8}}><button type="button" style={S.btnS} onClick={onClose}>Cancelar</button><button type="submit" style={S.btnP}>Agregar Cliente</button></div>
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
    <div style={{display:'flex',gap:12,justifyContent:'flex-end',marginTop:8}}><button type="button" style={S.btnS} onClick={onClose}>Cancelar</button><button type="submit" style={S.btnP}>Agregar Geocerca</button></div>
  </form>
}
