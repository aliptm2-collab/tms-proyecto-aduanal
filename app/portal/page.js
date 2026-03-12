'use client'
import { useState, useEffect, useRef } from 'react'
import { createClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'

const S = {
  app: { display:'flex', height:'100vh', background:'#f8f9fb', color:'#1e2a3a' },
  sidebar: { width:240, background:'#ffffff', borderRight:'1px solid #e2e5eb', display:'flex', flexDirection:'column', flexShrink:0 },
  navBtn: (a) => ({ display:'flex', alignItems:'center', gap:12, width:'100%', padding:'11px 16px', background:a?'#fdf2f4':'transparent', border:a?'1px solid rgba(194,32,64,0.12)':'1px solid transparent', borderRadius:10, color:a?'#c22040':'#5c6a7e', fontSize:13.5, fontWeight:a?600:500, cursor:'pointer', marginBottom:2, transition:'all 0.15s' }),
  main: { flex:1, overflow:'auto', padding:'32px 40px' },
  card: { background:'#ffffff', border:'1px solid #e2e5eb', borderRadius:14, padding:24, marginBottom:20 },
  statCard: { background:'#ffffff', border:'1px solid #e2e5eb', borderRadius:16, padding:'24px 28px', flex:1, minWidth:160 },
  tWrap: { background:'#ffffff', border:'1px solid #e2e5eb', borderRadius:14, overflow:'auto', boxShadow:'0 1px 3px rgba(0,0,0,0.03)' },
  table: { width:'100%', borderCollapse:'collapse' },
  th: { padding:'13px 20px', textAlign:'left', fontSize:11, fontWeight:600, color:'#8895a7', textTransform:'uppercase', letterSpacing:'1px', borderBottom:'1px solid #e2e5eb', background:'#f8f9fb', fontFamily:"'SF Mono','Fira Code',monospace", whiteSpace:'nowrap' },
  td: { padding:'13px 20px', fontSize:13, borderBottom:'1px solid #eff1f5' },
  mono: { fontFamily:"'SF Mono','Fira Code','Roboto Mono',monospace" },
  inp: { width:'100%', padding:'12px 16px', background:'#ffffff', border:'1px solid #e2e5eb', borderRadius:10, color:'#1e2a3a', fontSize:14, outline:'none' },
  btnP: { padding:'11px 24px', background:'#c22040', border:'none', borderRadius:10, color:'#fff', fontSize:13.5, fontWeight:700, cursor:'pointer' },
}

const STATUS = {
  pending:{ l:'Pendiente',c:'#f59e0b' }, dispatched:{ l:'Despachado',c:'#3b82f6' },
  in_transit:{ l:'En Tránsito',c:'#8b5cf6' }, delivered:{ l:'Entregado',c:'#10b981' },
  cancelled:{ l:'Cancelado',c:'#ef4444' },
}

function Badge({ status }) {
  const s = STATUS[status] || { l:status, c:'#8895a7' }
  return <span style={{ display:'inline-flex', alignItems:'center', gap:6, padding:'4px 12px', borderRadius:20, fontSize:11.5, fontWeight:600, ...S.mono, color:s.c, background:`${s.c}10`, border:`1px solid ${s.c}20` }}>
    <span style={{ width:6, height:6, borderRadius:'50%', background:s.c }}/>{s.l}
  </span>
}

const TABS = [
  { id:'dashboard', l:'Dashboard', i:'⬡' },
  { id:'orders', l:'Mis Envíos', i:'📦' },
  { id:'tracking', l:'Rastreo', i:'📡' },
  { id:'profile', l:'Mi Perfil', i:'👤' },
]

const ROUTES = [
  [{lat:32.534,lng:-117.02},{lat:32.537,lng:-117.01},{lat:32.540,lng:-116.99},{lat:32.543,lng:-116.97},{lat:32.545,lng:-116.95}],
  [{lat:32.515,lng:-117.03},{lat:32.518,lng:-117.04},{lat:32.521,lng:-117.05},{lat:32.524,lng:-117.06},{lat:32.527,lng:-117.07}],
]

export default function PortalPage() {
  const [tab, setTab] = useState('dashboard')
  const [orders, setOrders] = useState([])
  const [drivers, setDrivers] = useState([])
  const [vehicles, setVehicles] = useState([])
  const [loading, setLoading] = useState(true)
  const [clientName, setClientName] = useState('')
  const [clientData, setClientData] = useState(null)
  const [userEmail, setUserEmail] = useState('')
  const [fullName, setFullName] = useState('')
  const [filter, setFilter] = useState('all')
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/login'); return }
      setUserEmail(user.email)

      const { data: profile } = await supabase.from('profiles').select('client_id, full_name').eq('id', user.id).single()
      if (profile?.full_name) setFullName(profile.full_name)

      if (profile?.client_id) {
        const { data: client } = await supabase.from('clients').select('*').eq('id', profile.client_id).single()
        if (client) { setClientName(client.name); setClientData(client) }

        const { data: ord } = await supabase.from('orders').select('*').eq('client_id', profile.client_id).order('created_at', { ascending: false })
        setOrders(ord || [])

        const driverIds = [...new Set((ord||[]).map(o => o.driver_id).filter(Boolean))]
        const vehicleIds = [...new Set((ord||[]).map(o => o.vehicle_id).filter(Boolean))]
        if (driverIds.length) { const { data } = await supabase.from('drivers').select('*').in('id', driverIds); setDrivers(data || []) }
        if (vehicleIds.length) { const { data } = await supabase.from('vehicles').select('*').in('id', vehicleIds); setVehicles(data || []) }
      }
      setLoading(false)
    }
    load()
  }, [])

  async function logout() { await supabase.auth.signOut(); router.push('/login'); router.refresh() }

  if (loading) return <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'100vh', background:'#f8f9fb', color:'#8895a7', fontSize:15 }}>Cargando tu portal...</div>

  const drMap = Object.fromEntries(drivers.map(d => [d.id, d]))
  const vhMap = Object.fromEntries(vehicles.map(v => [v.id, v]))
  const active = orders.filter(o => ['in_transit','dispatched'].includes(o.status))
  const delivered = orders.filter(o => o.status === 'delivered')
  const pending = orders.filter(o => o.status === 'pending')
  const filtered = filter === 'all' ? orders : orders.filter(o => o.status === filter)

  function renderTab() {
    switch(tab) {
      case 'dashboard': return <>
        <div style={{display:'flex',gap:16,marginBottom:32,flexWrap:'wrap'}}>
          {[
            { n:active.length, l:'Activos', c:'#8b5cf6', i:'🚛' },
            { n:pending.length, l:'Pendientes', c:'#f59e0b', i:'📋' },
            { n:delivered.length, l:'Entregados', c:'#10b981', i:'✅' },
            { n:orders.length, l:'Total Envíos', c:'#3b82f6', i:'📦' },
          ].map((s,i) => <div key={i} style={S.statCard}>
            <div style={{fontSize:24,marginBottom:8}}>{s.i}</div>
            <div style={{fontSize:28,fontWeight:700,color:s.c}}>{s.n}</div>
            <div style={{fontSize:11,color:'#8895a7',marginTop:6,textTransform:'uppercase',letterSpacing:1,fontWeight:600}}>{s.l}</div>
          </div>)}
        </div>

        {active.length > 0 && <>
          <h2 style={{fontSize:20,fontWeight:700,marginBottom:16,color:'#162033'}}>Envíos Activos</h2>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill, minmax(340px, 1fr))',gap:16,marginBottom:32}}>
            {active.map(o => {
              const dr = drMap[o.driver_id], vh = vhMap[o.vehicle_id]
              return <div key={o.id} style={{...S.card, marginBottom:0}}>
                <div style={{display:'flex',justifyContent:'space-between',marginBottom:12}}>
                  <span style={{...S.mono,color:'#8895a7',fontSize:12}}>{o.order_code}</span>
                  <Badge status={o.status}/>
                </div>
                <div style={{fontSize:15,fontWeight:700,marginBottom:12,color:'#162033'}}>{o.cargo} · {o.weight}</div>
                <div style={{background:'#f8f9fb',borderRadius:10,padding:14,marginBottom:12,border:'1px solid #eff1f5'}}>
                  <div style={{fontSize:11,color:'#8895a7',marginBottom:4,fontWeight:600}}>RUTA</div>
                  <div style={{fontSize:13,color:'#1e2a3a'}}>{o.origin}</div>
                  <div style={{color:'#c22040',margin:'6px 0',fontWeight:700}}>↓</div>
                  <div style={{fontSize:13,color:'#1e2a3a'}}>{o.destination}</div>
                </div>
                <div style={{display:'flex',justifyContent:'space-between',fontSize:12,color:'#8895a7'}}>
                  <span>Operador: <span style={{color:'#1e2a3a',fontWeight:600}}>{dr?.name||'Por asignar'}</span></span>
                  <span>ETA: <span style={{color:'#f59e0b',fontWeight:600,...S.mono}}>{o.eta||'Por confirmar'}</span></span>
                </div>
              </div>
            })}
          </div>
        </>}

        <h2 style={{fontSize:20,fontWeight:700,marginBottom:16,color:'#162033'}}>Envíos Recientes</h2>
        <div style={S.tWrap}><table style={S.table}><thead><tr>
          <th style={S.th}>Código</th><th style={S.th}>Carga</th><th style={S.th}>Destino</th><th style={S.th}>Estatus</th><th style={S.th}>ETA</th>
        </tr></thead><tbody>
          {orders.slice(0,5).map(o => <tr key={o.id}>
            <td style={{...S.td,...S.mono}}>{o.order_code}</td>
            <td style={{...S.td,fontWeight:600}}>{o.cargo}</td>
            <td style={S.td}>{o.destination}</td>
            <td style={S.td}><Badge status={o.status}/></td>
            <td style={{...S.td,...S.mono}}>{o.eta||'—'}</td>
          </tr>)}
        </tbody></table></div>
      </>

      case 'orders': return <>
        <div style={{display:'flex',gap:8,marginBottom:20,flexWrap:'wrap'}}>
          {[{v:'all',l:'Todos'},{v:'in_transit',l:'En Tránsito'},{v:'dispatched',l:'Despachados'},{v:'pending',l:'Pendientes'},{v:'delivered',l:'Entregados'},{v:'cancelled',l:'Cancelados'}].map(f2 =>
            <button key={f2.v} onClick={() => setFilter(f2.v)} style={{padding:'8px 16px',borderRadius:20,border:'1px solid #e2e5eb',background:filter===f2.v?'#c22040':'#fff',color:filter===f2.v?'#fff':'#5c6a7e',fontSize:12,fontWeight:600,cursor:'pointer'}}>{f2.l} ({f2.v==='all'?orders.length:orders.filter(o=>o.status===f2.v).length})</button>
          )}
        </div>
        {filtered.length === 0
          ? <div style={{...S.card,textAlign:'center',padding:48,color:'#8895a7'}}>No se encontraron envíos con este filtro.</div>
          : <div style={S.tWrap}><table style={S.table}><thead><tr>
            <th style={S.th}>Código</th><th style={S.th}>Carga</th><th style={S.th}>Peso</th><th style={S.th}>Origen</th><th style={S.th}>Destino</th><th style={S.th}>Estatus</th><th style={S.th}>Operador</th><th style={S.th}>Vehículo</th><th style={S.th}>ETA</th>
          </tr></thead><tbody>
            {filtered.map(o => {
              const dr = drMap[o.driver_id], vh = vhMap[o.vehicle_id]
              return <tr key={o.id}>
                <td style={{...S.td,...S.mono}}>{o.order_code}</td>
                <td style={{...S.td,fontWeight:600}}>{o.cargo}</td>
                <td style={S.td}>{o.weight}</td>
                <td style={S.td}>{o.origin}</td>
                <td style={S.td}>{o.destination}</td>
                <td style={S.td}><Badge status={o.status}/></td>
                <td style={S.td}>{dr?.name||'—'}</td>
                <td style={{...S.td,...S.mono}}>{vh?.plate||'—'}</td>
                <td style={{...S.td,...S.mono}}>{o.eta||'—'}</td>
              </tr>
            })}
          </tbody></table></div>
        }
      </>

      case 'tracking': return <TrackingTab orders={active} drivers={drivers} vehicles={vehicles}/>

      case 'profile': return <>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:20}}>
          <div style={S.card}>
            <div style={{fontSize:10,color:'#8895a7',textTransform:'uppercase',letterSpacing:1,marginBottom:16,fontWeight:600}}>Información de Cuenta</div>
            <div style={{marginBottom:16}}><div style={{fontSize:11,color:'#8895a7',marginBottom:4}}>Nombre</div><div style={{fontSize:15,fontWeight:600}}>{fullName || '—'}</div></div>
            <div style={{marginBottom:16}}><div style={{fontSize:11,color:'#8895a7',marginBottom:4}}>Email</div><div style={{fontSize:15,fontWeight:600,...S.mono}}>{userEmail}</div></div>
            <div><div style={{fontSize:11,color:'#8895a7',marginBottom:4}}>Empresa</div><div style={{fontSize:15,fontWeight:600}}>{clientName || '—'}</div></div>
          </div>
          <div style={S.card}>
            <div style={{fontSize:10,color:'#8895a7',textTransform:'uppercase',letterSpacing:1,marginBottom:16,fontWeight:600}}>Datos de Empresa</div>
            {clientData ? <>
              <div style={{marginBottom:16}}><div style={{fontSize:11,color:'#8895a7',marginBottom:4}}>ID</div><div style={{fontSize:15,fontWeight:600,...S.mono}}>{clientData.short_id}</div></div>
              <div style={{marginBottom:16}}><div style={{fontSize:11,color:'#8895a7',marginBottom:4}}>Email</div><div style={{fontSize:15,fontWeight:600,...S.mono}}>{clientData.email || '—'}</div></div>
              <div><div style={{fontSize:11,color:'#8895a7',marginBottom:4}}>Teléfono</div><div style={{fontSize:15,fontWeight:600,...S.mono}}>{clientData.phone || '—'}</div></div>
            </> : <p style={{color:'#8895a7'}}>Sin datos de empresa vinculados.</p>}
          </div>
        </div>
        <div style={S.card}>
          <div style={{fontSize:10,color:'#8895a7',textTransform:'uppercase',letterSpacing:1,marginBottom:16,fontWeight:600}}>Resumen de Actividad</div>
          <div style={{display:'flex',gap:32,flexWrap:'wrap'}}>
            <div><div style={{fontSize:28,fontWeight:700,color:'#3b82f6'}}>{orders.length}</div><div style={{fontSize:12,color:'#8895a7',marginTop:4}}>Total de envíos</div></div>
            <div><div style={{fontSize:28,fontWeight:700,color:'#10b981'}}>{delivered.length}</div><div style={{fontSize:12,color:'#8895a7',marginTop:4}}>Entregados</div></div>
            <div><div style={{fontSize:28,fontWeight:700,color:'#8b5cf6'}}>{active.length}</div><div style={{fontSize:12,color:'#8895a7',marginTop:4}}>En tránsito</div></div>
            <div><div style={{fontSize:28,fontWeight:700,color:'#f59e0b'}}>{pending.length}</div><div style={{fontSize:12,color:'#8895a7',marginTop:4}}>Pendientes</div></div>
          </div>
        </div>
        <div style={{textAlign:'center',marginTop:24}}>
          <p style={{fontSize:13,color:'#8895a7',marginBottom:8}}>¿Necesitas ayuda? Contacta a tu agente de Proyecto Aduanal</p>
          <a href="https://proyecto-aduanal.vercel.app" target="_blank" style={{fontSize:13,color:'#c22040',textDecoration:'none',fontWeight:600}}>← Volver al sitio</a>
        </div>
      </>

      default: return null
    }
  }

  const tabInfo = { dashboard:'Resumen de tus operaciones', orders:'Historial completo de envíos', tracking:'Ubicación en tiempo real', profile:'Tu cuenta y empresa' }

  return <div style={S.app}>
    <div style={S.sidebar}>
      <div style={{padding:'24px 20px',borderBottom:'1px solid #e2e5eb',display:'flex',alignItems:'center',gap:12}}>
        <div style={{width:40,height:40,borderRadius:12,background:'#162033',display:'flex',alignItems:'center',justifyContent:'center',fontSize:18,fontWeight:800,color:'#fff',letterSpacing:'-0.5px',flexShrink:0}}>PA</div>
        <div><div style={{fontSize:15,fontWeight:700,color:'#162033',letterSpacing:'-0.3px'}}>Proyecto Aduanal</div><div style={{fontSize:10,color:'#8895a7',letterSpacing:'0.5px',fontWeight:600}}>PORTAL CLIENTES</div></div>
      </div>
      <div style={{padding:'16px 12px 8px',borderBottom:'1px solid #e2e5eb'}}>
        <div style={{fontSize:14,fontWeight:700,color:'#162033',marginBottom:2}}>{clientName || 'Cliente'}</div>
        <div style={{fontSize:11,color:'#8895a7',fontFamily:"'SF Mono','Fira Code',monospace"}}>{userEmail}</div>
      </div>
      <div style={{padding:'12px 10px',flex:1,overflowY:'auto'}}>
        {TABS.map(t => <button key={t.id} style={S.navBtn(tab===t.id)} onClick={() => setTab(t.id)}>
          <span style={{fontSize:16,flexShrink:0,opacity:tab===t.id?1:0.6}}>{t.i}</span><span>{t.l}</span>
        </button>)}
      </div>
      <div style={{padding:'16px 20px',borderTop:'1px solid #e2e5eb'}}>
        <button onClick={logout} style={{background:'none',border:'none',color:'#c22040',fontSize:13,cursor:'pointer',fontWeight:600,padding:0}}>Cerrar Sesión</button>
      </div>
    </div>
    <div style={tab === 'tracking' ? { flex:1, overflow:'hidden', padding:'24px 28px' } : S.main}>
      <div style={{marginBottom:tab==='tracking'?16:32}}>
        <h1 style={{fontSize:26,fontWeight:800,letterSpacing:'-0.5px',color:'#162033'}}>{TABS.find(t=>t.id===tab)?.l}</h1>
        <p style={{marginTop:4,color:'#8895a7',fontSize:14}}>{tabInfo[tab]}</p>
      </div>
      {renderTab()}
    </div>
  </div>
}

function TrackingTab({ orders, drivers, vehicles }) {
  const mapRef = useRef(null)
  const mapInstanceRef = useRef(null)
  const markersRef = useRef({})
  const [L, setL] = useState(null)
  const [positions, setPositions] = useState({})
  const [selected, setSelected] = useState(null)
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

  const drMap = Object.fromEntries(drivers.map(d => [d.id, d]))
  const vhMap = Object.fromEntries(vehicles.map(v => [v.id, v]))
  const activeWithVehicles = orders.filter(o => o.vehicle_id)

  useEffect(() => {
    if (!activeWithVehicles.length) return
    activeWithVehicles.forEach((o, i) => {
      if (!routeIdx.current[o.vehicle_id]) routeIdx.current[o.vehicle_id] = { route: i % ROUTES.length, step: Math.floor(Math.random() * 3) }
    })
    const interval = setInterval(() => {
      setPositions(prev => {
        const next = { ...prev }
        activeWithVehicles.forEach(o => {
          const ri = routeIdx.current[o.vehicle_id]
          if (!ri) return
          const route = ROUTES[ri.route]
          const pt = route[ri.step]
          const jitter = () => (Math.random() - 0.5) * 0.002
          next[o.vehicle_id] = { lat: pt.lat + jitter(), lng: pt.lng + jitter(), speed: Math.floor(40 + Math.random() * 60), heading: Math.floor(Math.random() * 360), updated: new Date().toLocaleTimeString() }
          ri.step = (ri.step + 1) % route.length
        })
        return next
      })
    }, 3000)
    return () => clearInterval(interval)
  }, [activeWithVehicles.length])

  useEffect(() => {
    if (!mapInstanceRef.current || !L || !Object.keys(positions).length) return
    const map = mapInstanceRef.current
    activeWithVehicles.forEach(o => {
      const pos = positions[o.vehicle_id]
      if (!pos) return
      const vh = vhMap[o.vehicle_id]
      const dr = drMap[o.driver_id]
      const icon = L.divIcon({ className:'', html:'<div style="width:32px;height:32px;border-radius:50%;background:#c22040;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;font-size:14px;color:#fff;cursor:pointer">🚛</div>', iconSize:[32,32], iconAnchor:[16,16] })
      if (markersRef.current[o.vehicle_id]) {
        markersRef.current[o.vehicle_id].setLatLng([pos.lat, pos.lng])
      } else {
        const marker = L.marker([pos.lat, pos.lng], { icon }).bindPopup('<b>'+(vh?.plate||'')+'</b><br/>'+o.cargo+'<br/>'+(dr?.name||'')+'<br/>'+pos.speed+' km/h').addTo(map)
        marker.on('click', () => setSelected(o.vehicle_id))
        markersRef.current[o.vehicle_id] = marker
      }
    })
  }, [positions, L])

  const selectedOrder = activeWithVehicles.find(o => o.vehicle_id === selected)
  const selectedVh = selected ? vhMap[selected] : null
  const selectedDr = selectedOrder ? drMap[selectedOrder.driver_id] : null
  const selectedPos = positions[selected]

  if (!activeWithVehicles.length) return <div style={{background:'#fff',border:'1px solid #e2e5eb',borderRadius:16,padding:48,textAlign:'center',color:'#8895a7'}}>
    <div style={{fontSize:48,marginBottom:12}}>📍</div>
    <div style={{fontSize:16,fontWeight:600}}>Sin envíos activos para rastrear</div>
    <div style={{fontSize:13,marginTop:8}}>Cuando tengas envíos en tránsito, podrás ver su ubicación aquí.</div>
  </div>

  return <div style={{display:'flex',gap:0,height:'calc(100vh - 160px)',borderRadius:14,overflow:'hidden',border:'1px solid #e2e5eb'}}>
    <div style={{flex:1,position:'relative'}}>
      <div ref={mapRef} style={{width:'100%',height:'100%'}}/>
      <div style={{position:'absolute',top:12,left:12,zIndex:1000,display:'flex',gap:8,flexWrap:'wrap'}}>
        {activeWithVehicles.map(o => {
          const vh = vhMap[o.vehicle_id]
          return <button key={o.id} onClick={() => { setSelected(o.vehicle_id); const pos=positions[o.vehicle_id]; if(pos&&mapInstanceRef.current) mapInstanceRef.current.flyTo([pos.lat,pos.lng],14,{duration:1.5}) }} style={{padding:'6px 12px',borderRadius:20,border:selected===o.vehicle_id?'2px solid #c22040':'1px solid #e2e5eb',background:'#fff',color:selected===o.vehicle_id?'#c22040':'#5c6a7e',fontSize:11,fontWeight:600,cursor:'pointer',fontFamily:"'SF Mono','Fira Code',monospace"}}>{vh?.plate||o.order_code}</button>
        })}
      </div>
    </div>
    <div style={{width:280,background:'#fff',borderLeft:'1px solid #e2e5eb',overflowY:'auto',flexShrink:0}}>
      <div style={{padding:'16px 18px',borderBottom:'1px solid #e2e5eb'}}>
        <div style={{fontSize:14,fontWeight:700,color:'#162033'}}>Detalles del Envío</div>
      </div>
      {selectedOrder && selectedPos ? (
        <div style={{padding:18}}>
          <div style={{fontSize:14,fontWeight:700,color:'#162033',marginBottom:4,fontFamily:"'SF Mono','Fira Code',monospace"}}>{selectedVh?.plate||selectedOrder.order_code}</div>
          <div style={{fontSize:12,color:'#5c6a7e',marginBottom:16}}>{selectedOrder.cargo} · {selectedOrder.weight}</div>
          <div style={{background:'#f8f9fb',borderRadius:10,padding:12,marginBottom:12,border:'1px solid #eff1f5'}}>
            <div style={{fontSize:10,color:'#8895a7',textTransform:'uppercase',letterSpacing:1,marginBottom:4}}>Ruta</div>
            <div style={{fontSize:13,color:'#1e2a3a'}}>{selectedOrder.origin}</div>
            <div style={{color:'#c22040',margin:'4px 0',fontWeight:700,fontSize:12}}>→</div>
            <div style={{fontSize:13,color:'#1e2a3a'}}>{selectedOrder.destination}</div>
          </div>
          {selectedDr && <div style={{background:'#f8f9fb',borderRadius:10,padding:12,marginBottom:12,border:'1px solid #eff1f5'}}>
            <div style={{fontSize:10,color:'#8895a7',textTransform:'uppercase',letterSpacing:1,marginBottom:4}}>Operador</div>
            <div style={{fontSize:13,fontWeight:600,color:'#1e2a3a'}}>{selectedDr.name}</div>
          </div>}
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
            <div style={{background:'#f8f9fb',borderRadius:8,padding:10,border:'1px solid #eff1f5',textAlign:'center'}}>
              <div style={{fontSize:10,color:'#8895a7',marginBottom:4}}>Velocidad</div>
              <div style={{fontSize:16,fontWeight:700,color:selectedPos.speed>90?'#ef4444':'#162033',fontFamily:"'SF Mono','Fira Code',monospace"}}>{selectedPos.speed} km/h</div>
            </div>
            <div style={{background:'#f8f9fb',borderRadius:8,padding:10,border:'1px solid #eff1f5',textAlign:'center'}}>
              <div style={{fontSize:10,color:'#8895a7',marginBottom:4}}>ETA</div>
              <div style={{fontSize:14,fontWeight:700,color:'#f59e0b',fontFamily:"'SF Mono','Fira Code',monospace"}}>{selectedOrder.eta||'TBD'}</div>
            </div>
          </div>
          <div style={{marginTop:12,fontSize:10,color:'#8895a7',fontFamily:"'SF Mono','Fira Code',monospace"}}>Actualizado: {selectedPos.updated}</div>
        </div>
      ) : (
        <div style={{padding:18}}>
          <div style={{textAlign:'center',padding:'40px 0',color:'#8895a7'}}>
            <div style={{fontSize:32,marginBottom:8}}>📍</div>
            <div style={{fontSize:13,fontWeight:600}}>Selecciona un envío</div>
            <div style={{fontSize:12,marginTop:4}}>Haz clic en un marcador o placa</div>
          </div>
          {activeWithVehicles.map(o => {
            const pos = positions[o.vehicle_id], vh = vhMap[o.vehicle_id]
            return <div key={o.id} onClick={() => { setSelected(o.vehicle_id); const p=positions[o.vehicle_id]; if(p&&mapInstanceRef.current) mapInstanceRef.current.flyTo([p.lat,p.lng],14,{duration:1.5}) }} style={{padding:'12px 0',borderBottom:'1px solid #eff1f5',cursor:'pointer'}}>
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                <div><div style={{fontSize:13,fontWeight:600,color:'#1e2a3a',fontFamily:"'SF Mono','Fira Code',monospace"}}>{vh?.plate||o.order_code}</div><div style={{fontSize:11,color:'#8895a7'}}>{o.cargo}</div></div>
                {pos && <span style={{fontSize:12,fontWeight:700,color:pos.speed>90?'#ef4444':'#8b5cf6',fontFamily:"'SF Mono','Fira Code',monospace"}}>{pos.speed} km/h</span>}
              </div>
            </div>
          })}
        </div>
      )}
    </div>
  </div>
}
