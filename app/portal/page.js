'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'

const S = {
  mono: { fontFamily: "'SF Mono','Fira Code','Roboto Mono',monospace" },
  th: { padding:'14px 20px', textAlign:'left', fontSize:11, fontWeight:600, color:'#8895a7', textTransform:'uppercase', letterSpacing:'1.2px', borderBottom:'1px solid #e2e5eb', background:'#f8f9fb', fontFamily:"'SF Mono','Fira Code',monospace", whiteSpace:'nowrap' },
  td: { padding:'14px 20px', fontSize:13, borderBottom:'1px solid #eff1f5', color:'#1e2a3a' },
}

const STATUS = {
  pending:{ l:'Pendiente',c:'#f59e0b' }, dispatched:{ l:'Despachado',c:'#3b82f6' },
  in_transit:{ l:'En Tránsito',c:'#8b5cf6' }, delivered:{ l:'Entregado',c:'#1a8a5c' },
  cancelled:{ l:'Cancelado',c:'#ef4444' },
}

function Badge({ status }) {
  const s = STATUS[status] || { l:status, c:'#8895a7' }
  return <span style={{ display:'inline-flex', alignItems:'center', gap:6, padding:'4px 12px', borderRadius:20, fontSize:12, fontWeight:600, fontFamily:"'SF Mono','Fira Code',monospace", color:s.c, background:`${s.c}12`, border:`1px solid ${s.c}22` }}>
    <span style={{ width:6, height:6, borderRadius:'50%', background:s.c }}/>{s.l}
  </span>
}

export default function PortalPage() {
  const [orders, setOrders] = useState([])
  const [drivers, setDrivers] = useState([])
  const [vehicles, setVehicles] = useState([])
  const [loading, setLoading] = useState(true)
  const [clientName, setClientName] = useState('')
  const [userEmail, setUserEmail] = useState('')
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/login'); return }
      setUserEmail(user.email)

      const { data: profile } = await supabase.from('profiles').select('client_id').eq('id', user.id).single()

      if (profile?.client_id) {
        const { data: client } = await supabase.from('clients').select('name').eq('id', profile.client_id).single()
        if (client) setClientName(client.name)

        const { data: ord } = await supabase.from('orders').select('*').eq('client_id', profile.client_id).order('created_at', { ascending: false })
        setOrders(ord || [])

        const driverIds = [...new Set((ord||[]).map(o => o.driver_id).filter(Boolean))]
        const vehicleIds = [...new Set((ord||[]).map(o => o.vehicle_id).filter(Boolean))]

        if (driverIds.length) {
          const { data: dr } = await supabase.from('drivers').select('*').in('id', driverIds)
          setDrivers(dr || [])
        }
        if (vehicleIds.length) {
          const { data: vh } = await supabase.from('vehicles').select('*').in('id', vehicleIds)
          setVehicles(vh || [])
        }
      }
      setLoading(false)
    }
    load()
  }, [])

  async function logout() {
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  if (loading) return <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'100vh', background:'#f8f9fb', color:'#8895a7' }}>Cargando tu portal...</div>

  const drMap = Object.fromEntries(drivers.map(d => [d.id, d]))
  const vhMap = Object.fromEntries(vehicles.map(v => [v.id, v]))
  const active = orders.filter(o => ['in_transit','dispatched'].includes(o.status))
  const delivered = orders.filter(o => o.status === 'delivered')
  const pending = orders.filter(o => o.status === 'pending')

  return (
    <div style={{ minHeight:'100vh', background:'#f8f9fb', color:'#1e2a3a' }}>
      {/* HEADER */}
      <div style={{ padding:'16px 40px', borderBottom:'1px solid #e2e5eb', display:'flex', justifyContent:'space-between', alignItems:'center', background:'#ffffff' }}>
        <div style={{ display:'flex', alignItems:'center', gap:16 }}>
          <div style={{ width:40, height:40, borderRadius:12, background:'#162033', display:'flex', alignItems:'center', justifyContent:'center', fontSize:18, fontWeight:800, color:'#ffffff', letterSpacing:'-0.5px' }}>PA</div>
          <div>
            <div style={{ fontSize:16, fontWeight:700, color:'#162033' }}>Proyecto Aduanal</div>
            <div style={{ fontSize:11, color:'#8895a7', letterSpacing:1, fontWeight:600 }}>PORTAL DE CLIENTES</div>
          </div>
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:20 }}>
          <div style={{ textAlign:'right' }}>
            <div style={{ fontSize:14, fontWeight:600, color:'#162033' }}>{clientName}</div>
            <div style={{ fontSize:11, color:'#8895a7', ...S.mono }}>{userEmail}</div>
          </div>
          <button onClick={logout} style={{ padding:'10px 24px', background:'#f8f9fb', border:'1px solid #e2e5eb', borderRadius:10, color:'#1e2a3a', fontSize:13, fontWeight:600, cursor:'pointer', transition:'all 0.15s' }}>Cerrar Sesión</button>
        </div>
      </div>

      <div style={{ padding:'32px 40px', maxWidth:1200, margin:'0 auto' }}>
        {/* WELCOME */}
        <h1 style={{ fontSize:28, fontWeight:800, letterSpacing:'-0.5px', marginBottom:8, color:'#162033' }}>Bienvenido, {clientName || 'Cliente'}</h1>
        <p style={{ color:'#8895a7', fontSize:14, marginBottom:32 }}>Rastrea tus envíos en tiempo real</p>

        {/* STATS */}
        <div style={{ display:'flex', gap:16, marginBottom:32, flexWrap:'wrap' }}>
          {[
            { n:active.length, l:'Activos', c:'#8b5cf6', i:'🚛' },
            { n:pending.length, l:'Pendientes', c:'#f59e0b', i:'📋' },
            { n:delivered.length, l:'Entregados', c:'#1a8a5c', i:'✅' },
            { n:orders.length, l:'Total de Envíos', c:'#3b82f6', i:'📦' },
          ].map((s,i) => <div key={i} style={{ background:'#ffffff', border:'1px solid #e2e5eb', borderRadius:16, padding:'24px 28px', flex:1, minWidth:160, boxShadow:'0 1px 3px rgba(0,0,0,0.03)' }}>
            <div style={{ fontSize:24, marginBottom:8 }}>{s.i}</div>
            <div style={{ fontSize:28, fontWeight:700, color:s.c }}>{s.n}</div>
            <div style={{ fontSize:12, color:'#8895a7', marginTop:6, textTransform:'uppercase', letterSpacing:1, fontWeight:600 }}>{s.l}</div>
          </div>)}
        </div>

        {/* ACTIVE SHIPMENTS CARDS */}
        {active.length > 0 && <>
          <h2 style={{ fontSize:20, fontWeight:700, marginBottom:16, color:'#162033' }}>Envíos Activos</h2>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(340px, 1fr))', gap:16, marginBottom:32 }}>
            {active.map(o => {
              const dr = drMap[o.driver_id]
              const vh = vhMap[o.vehicle_id]
              return <div key={o.id} style={{ background:'#ffffff', border:'1px solid #e2e5eb', borderRadius:16, padding:24, boxShadow:'0 1px 3px rgba(0,0,0,0.03)' }}>
                <div style={{ display:'flex', justifyContent:'space-between', marginBottom:12 }}>
                  <span style={{ ...S.mono, color:'#8895a7', fontSize:12 }}>{o.order_code}</span>
                  <Badge status={o.status}/>
                </div>
                <div style={{ fontSize:15, fontWeight:700, marginBottom:12, color:'#162033' }}>{o.cargo} · {o.weight}</div>
                <div style={{ background:'#f8f9fb', borderRadius:10, padding:14, marginBottom:12, border:'1px solid #eff1f5' }}>
                  <div style={{ fontSize:11, color:'#8895a7', marginBottom:4, fontWeight:600 }}>RUTA</div>
                  <div style={{ fontSize:13, color:'#1e2a3a' }}>{o.origin}</div>
                  <div style={{ color:'#c22040', margin:'6px 0', fontWeight:700 }}>↓</div>
                  <div style={{ fontSize:13, color:'#1e2a3a' }}>{o.destination}</div>
                </div>
                <div style={{ display:'flex', justifyContent:'space-between', fontSize:12, color:'#8895a7' }}>
                  <span>Operador: <span style={{ color:'#1e2a3a', fontWeight:600 }}>{dr?.name || 'Por asignar'}</span></span>
                  <span>Vehículo: <span style={{ color:'#1e2a3a', fontWeight:600, ...S.mono }}>{vh?.plate || 'Por asignar'}</span></span>
                </div>
                <div style={{ marginTop:12, fontSize:12, color:'#8895a7' }}>
                  ETA: <span style={{ color:'#f59e0b', fontWeight:600, ...S.mono }}>{o.eta || 'Por confirmar'}</span>
                </div>
              </div>
            })}
          </div>
        </>}

        {/* ALL ORDERS TABLE */}
        <h2 style={{ fontSize:20, fontWeight:700, marginBottom:16, color:'#162033' }}>Todos los Envíos</h2>
        {orders.length === 0
          ? <div style={{ background:'#ffffff', border:'1px solid #e2e5eb', borderRadius:16, padding:48, textAlign:'center', color:'#8895a7' }}>No se encontraron envíos para tu cuenta.</div>
          : <div style={{ background:'#ffffff', border:'1px solid #e2e5eb', borderRadius:16, overflow:'auto', boxShadow:'0 1px 3px rgba(0,0,0,0.03)' }}>
            <table style={{ width:'100%', borderCollapse:'collapse' }}>
              <thead><tr>
                <th style={S.th}>Código</th><th style={S.th}>Carga</th><th style={S.th}>Origen</th><th style={S.th}>Destino</th><th style={S.th}>Estatus</th><th style={S.th}>Operador</th><th style={S.th}>Vehículo</th><th style={S.th}>ETA</th>
              </tr></thead>
              <tbody>
                {orders.map(o => {
                  const dr = drMap[o.driver_id]
                  const vh = vhMap[o.vehicle_id]
                  return <tr key={o.id}>
                    <td style={{...S.td,...S.mono}}>{o.order_code}</td>
                    <td style={{...S.td,fontWeight:600}}>{o.cargo} · {o.weight}</td>
                    <td style={S.td}>{o.origin}</td>
                    <td style={S.td}>{o.destination}</td>
                    <td style={S.td}><Badge status={o.status}/></td>
                    <td style={S.td}>{dr?.name || '—'}</td>
                    <td style={{...S.td,...S.mono}}>{vh?.plate || '—'}</td>
                    <td style={{...S.td,...S.mono}}>{o.eta || '—'}</td>
                  </tr>
                })}
              </tbody>
            </table>
          </div>
        }

        <div style={{ textAlign:'center', marginTop:48, padding:20, color:'#8895a7', fontSize:12 }}>
          Proyecto Aduanal — Portal de Clientes · Contacta a tu agente para actualizaciones de envíos
        </div>
        <div style={{ textAlign:'center', marginTop:8 }}>
          <a href="https://proyectoaduanal.com" style={{ fontSize:13, color:'#c22040', textDecoration:'none', fontWeight:600 }}>← Volver al sitio</a>
        </div>
      </div>
    </div>
  )
}
