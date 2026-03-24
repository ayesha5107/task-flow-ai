'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { RiSparklingLine, RiMailLine, RiLockLine, RiEyeLine, RiEyeOffLine } from 'react-icons/ri'
import { authApi } from '@/lib/api'
import { useStore } from '@/store/useStore'
import toast from 'react-hot-toast'

export default function LoginPage() {
  const [form, setForm]   = useState({ email:'', password:'' })
  const [show, setShow]   = useState(false)
  const [loading, setLoading] = useState(false)
  const { setAuth, user } = useStore()
  const router            = useRouter()
  const set = (k: string) => (e: any) => setForm(f => ({...f, [k]:e.target.value}))

  useEffect(() => {
    if (user) router.push('/kanban')
  }, [user])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await authApi.login(form) as any
      setAuth(res.user, res.access_token)
      toast.success(`Welcome back, ${res.user.full_name.split(' ')[0]}! ✨`)
      router.push('/kanban')
    } catch (err: any) {
      toast.error(err?.detail || 'Invalid credentials')
    } finally { setLoading(false) }
  }

  return (
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'radial-gradient(ellipse at 50% -10%,rgba(163,230,203,.06) 0%,transparent 60%),var(--bg)', padding:24 }}>
      {/* Ambient glow blobs */}
      <div style={{ position:'fixed', top:-200, right:-200, width:600, height:600, borderRadius:'50%', background:'radial-gradient(circle,rgba(163,230,203,.04) 0%,transparent 70%)', pointerEvents:'none' }}/>
      <div style={{ position:'fixed', bottom:-200, left:-200, width:500, height:500, borderRadius:'50%', background:'radial-gradient(circle,rgba(91,141,238,.04) 0%,transparent 70%)', pointerEvents:'none' }}/>

      <motion.div
        initial={{ opacity:0, y:20 }}
        animate={{ opacity:1, y:0 }}
        transition={{ duration:.4 }}
        style={{ width:'100%', maxWidth:400 }}>

        {/* Logo */}
        <div style={{ textAlign:'center', marginBottom:32 }}>
          <div style={{ display:'inline-flex', alignItems:'center', justifyContent:'center', width:52, height:52, borderRadius:16, background:'linear-gradient(135deg,rgba(163,230,203,.2),rgba(91,141,238,.2))', border:'1px solid rgba(163,230,203,.25)', marginBottom:16 }}>
            <RiSparklingLine size={24} style={{ color:'var(--neural)' }}/>
          </div>
          <h1 style={{ fontFamily:'var(--font-display)', fontWeight:800, fontSize:24, letterSpacing:'-.03em', marginBottom:6 }}>
            TaskFlow <span style={{ color:'var(--neural)' }}>AI</span>
          </h1>
          <p style={{ fontSize:14, color:'var(--muted)' }}>Sign in to your workspace</p>
        </div>

        {/* Card */}
        <div className="card" style={{ padding:28, border:'1px solid rgba(163,230,203,.1)' }}>
          <form onSubmit={submit} style={{ display:'flex', flexDirection:'column', gap:16 }}>
            <div>
              <label style={{ fontSize:11, fontWeight:700, color:'var(--muted)', display:'block', marginBottom:7, textTransform:'uppercase', letterSpacing:'.06em' }}>Email</label>
              <div style={{ position:'relative' }}>
                <RiMailLine size={15} style={{ position:'absolute', left:13, top:'50%', transform:'translateY(-50%)', color:'var(--dim)' }}/>
                <input type="email" required value={form.email} onChange={set('email')}
                  placeholder="you@company.com"
                  className="input" style={{ paddingLeft:38 }}/>
              </div>
            </div>
            <div>
              <label style={{ fontSize:11, fontWeight:700, color:'var(--muted)', display:'block', marginBottom:7, textTransform:'uppercase', letterSpacing:'.06em' }}>Password</label>
              <div style={{ position:'relative' }}>
                <RiLockLine size={15} style={{ position:'absolute', left:13, top:'50%', transform:'translateY(-50%)', color:'var(--dim)' }}/>
                <input type={show?'text':'password'} required value={form.password} onChange={set('password')}
                  placeholder="••••••••"
                  className="input" style={{ paddingLeft:38, paddingRight:40 }}/>
                <button type="button" onClick={() => setShow(!show)}
                  style={{ position:'absolute', right:12, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', cursor:'pointer', color:'var(--dim)', display:'flex' }}>
                  {show ? <RiEyeOffLine size={15}/> : <RiEyeLine size={15}/>}
                </button>
              </div>
            </div>
            <button type="submit" className="btn btn-neural" disabled={loading}
              style={{ width:'100%', height:42, fontSize:14, marginTop:4 }}>
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="ai-dot" style={{width:6,height:6}}/>
                  Signing in...
                </span>
              ) : 'Sign In'}
            </button>
          </form>

          <div style={{ marginTop:20, paddingTop:20, borderTop:'1px solid var(--border)', textAlign:'center' }}>
            <p style={{ fontSize:13, color:'var(--muted)' }}>
              New to TaskFlow?{' '}
              <Link href="/register" style={{ color:'var(--neural)', fontWeight:600, textDecoration:'none' }}>
                Create account
              </Link>
            </p>
          </div>
        </div>

        <p style={{ textAlign:'center', fontSize:11, color:'var(--dim)', marginTop:16 }}>
          Powered by GPT-4o · FastAPI · Next.js
        </p>
      </motion.div>
    </div>
  )
}