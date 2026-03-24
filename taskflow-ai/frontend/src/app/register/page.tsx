'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { RiSparklingLine, RiUserLine, RiMailLine, RiLockLine } from 'react-icons/ri'
import { authApi } from '@/lib/api'
import { useStore } from '@/store/useStore'
import toast from 'react-hot-toast'

export default function RegisterPage() {
  const [form, setForm]   = useState({ full_name:'', email:'', password:'' })
  const [loading, setLoading] = useState(false)
  const { setAuth }       = useStore()
  const router            = useRouter()
  const set = (k: string) => (e: any) => setForm(f => ({...f, [k]:e.target.value}))

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await authApi.register(form) as any
      setAuth(res.user, res.access_token)
      toast.success(`Welcome to TaskFlow AI, ${res.user.full_name.split(' ')[0]}! 🎉`)
      router.push('/kanban')
    } catch (err: any) {
      toast.error(err?.detail || 'Registration failed')
    } finally { setLoading(false) }
  }

  const fields = [
    { key:'full_name', label:'Full Name', icon:RiUserLine, type:'text',     placeholder:'Alex Johnson' },
    { key:'email',     label:'Email',     icon:RiMailLine, type:'email',    placeholder:'alex@company.com' },
    { key:'password',  label:'Password',  icon:RiLockLine, type:'password', placeholder:'Min 8 characters' },
  ]

  return (
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'radial-gradient(ellipse at 50% -10%,rgba(91,141,238,.06) 0%,transparent 60%),var(--bg)', padding:24 }}>
      <div style={{ position:'fixed', top:-200, left:-200, width:600, height:600, borderRadius:'50%', background:'radial-gradient(circle,rgba(91,141,238,.04) 0%,transparent 70%)', pointerEvents:'none' }}/>

      <motion.div initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} transition={{ duration:.4 }}
        style={{ width:'100%', maxWidth:400 }}>

        <div style={{ textAlign:'center', marginBottom:32 }}>
          <div style={{ display:'inline-flex', alignItems:'center', justifyContent:'center', width:52, height:52, borderRadius:16, background:'linear-gradient(135deg,rgba(163,230,203,.2),rgba(91,141,238,.2))', border:'1px solid rgba(163,230,203,.25)', marginBottom:16 }}>
            <RiSparklingLine size={24} style={{ color:'var(--neural)' }}/>
          </div>
          <h1 style={{ fontFamily:'var(--font-display)', fontWeight:800, fontSize:24, letterSpacing:'-.03em', marginBottom:6 }}>
            Get Started Free
          </h1>
          <p style={{ fontSize:14, color:'var(--muted)' }}>1,000 AI credits included</p>
        </div>

        <div className="card" style={{ padding:28, border:'1px solid rgba(91,141,238,.1)' }}>
          <form onSubmit={submit} style={{ display:'flex', flexDirection:'column', gap:16 }}>
            {fields.map(({ key, label, icon:Icon, type, placeholder }) => (
              <div key={key}>
                <label style={{ fontSize:11, fontWeight:700, color:'var(--muted)', display:'block', marginBottom:7, textTransform:'uppercase', letterSpacing:'.06em' }}>{label}</label>
                <div style={{ position:'relative' }}>
                  <Icon size={15} style={{ position:'absolute', left:13, top:'50%', transform:'translateY(-50%)', color:'var(--dim)' }}/>
                  <input type={type} required value={(form as any)[key]} onChange={set(key)}
                    placeholder={placeholder}
                    className="input" style={{ paddingLeft:38 }}
                    minLength={key==='password'?8:undefined}/>
                </div>
              </div>
            ))}
            <button type="submit" className="btn btn-neural" disabled={loading}
              style={{ width:'100%', height:42, fontSize:14, marginTop:4 }}>
              {loading ? 'Creating account...' : 'Create Free Account'}
            </button>
          </form>
          <div style={{ marginTop:20, paddingTop:20, borderTop:'1px solid var(--border)', textAlign:'center' }}>
            <p style={{ fontSize:13, color:'var(--muted)' }}>
              Already have an account?{' '}
              <Link href="/login" style={{ color:'var(--neural)', fontWeight:600, textDecoration:'none' }}>Sign in</Link>
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  )
}