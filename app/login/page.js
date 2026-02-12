'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  async function handleLogin(e) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const { data, error: err } = await supabase.auth.signInWithPassword({ email, password })
    if (err) { setError(err.message); setLoading(false); return }
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', data.user.id).single()
    router.push(profile?.role === 'admin' ? '/admin' : '/portal')
    router.refresh()
  }

  return (
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'#f8f9fb' }}>
      <div style={{ width:'100%', maxWidth:440, padding:48, borderRadius:20, background:'#ffffff', border:'1px solid #e2e5eb', boxShadow:'0 4px 24px rgba(0,0,0,0.04)' }}>
        <div style={{ textAlign:'center', marginBottom:40 }}>
          <div style={{ width:56, height:56, borderRadius:14, margin:'0 auto 20px', background:'#162033', display:'flex', alignItems:'center', justifyContent:'center', fontSize:22, fontWeight:800, color:'#ffffff', fontFamily:"var(--font-body)", letterSpacing:'-0.5px' }}>PA</div>
          <h1 style={{ fontSize:22, fontWeight:700, color:'#162033', letterSpacing:'-0.5px' }}>Proyecto Aduanal</h1>
          <p style={{ color:'#8895a7', fontSize:14, marginTop:6 }}>Transporte & Comercializadora</p>
        </div>
        <form onSubmit={handleLogin}>
          <div style={{ marginBottom:16 }}>
            <label style={{ display:'block', fontSize:11, color:'#8895a7', textTransform:'uppercase', letterSpacing:1.2, marginBottom:8, fontWeight:600 }}>Correo electrónico</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="tu@correo.com" style={{
              width:'100%', padding:'14px 18px', background:'#f8f9fb', border:'1px solid #e2e5eb', borderRadius:10,
              color:'#1e2a3a', fontSize:15, fontFamily:'var(--font-body)', outline:'none', transition:'border-color 0.2s',
            }} onFocus={e => e.target.style.borderColor='#c22040'} onBlur={e => e.target.style.borderColor='#e2e5eb'} />
          </div>
          <div style={{ marginBottom:28 }}>
            <label style={{ display:'block', fontSize:11, color:'#8895a7', textTransform:'uppercase', letterSpacing:1.2, marginBottom:8, fontWeight:600 }}>Contraseña</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="••••••••" style={{
              width:'100%', padding:'14px 18px', background:'#f8f9fb', border:'1px solid #e2e5eb', borderRadius:10,
              color:'#1e2a3a', fontSize:15, fontFamily:'var(--font-body)', outline:'none', transition:'border-color 0.2s',
            }} onFocus={e => e.target.style.borderColor='#c22040'} onBlur={e => e.target.style.borderColor='#e2e5eb'} />
          </div>
          {error && <div style={{ padding:'12px 16px', borderRadius:10, marginBottom:16, background:'#fdf2f4', border:'1px solid rgba(194,32,64,0.15)', color:'#c22040', fontSize:13, fontWeight:600 }}>{error}</div>}
          <button type="submit" disabled={loading} style={{
            width:'100%', padding:16, border:'none', borderRadius:12,
            background: loading ? '#e2e5eb' : '#c22040',
            color: loading ? '#8895a7' : '#ffffff', fontSize:16, fontWeight:700, cursor: loading ? 'wait' : 'pointer',
            transition:'background 0.2s',
          }}>{loading ? 'Iniciando sesión...' : 'Iniciar Sesión'}</button>
        </form>
        <p style={{ textAlign:'center', marginTop:32, fontSize:12, color:'#8895a7' }}>Acceso para clientes y administradores</p>
        <div style={{ textAlign:'center', marginTop:16 }}>
          <a href="https://proyectoaduanal.com" style={{ fontSize:13, color:'#c22040', textDecoration:'none', fontWeight:600 }}>← Volver al sitio</a>
        </div>
      </div>
    </div>
  )
}
