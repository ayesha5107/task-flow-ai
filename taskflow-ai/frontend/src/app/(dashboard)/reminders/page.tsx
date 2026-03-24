'use client'
import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { format, isPast, formatDistanceToNow } from 'date-fns'
import {
  RiBellLine, RiAddLine, RiSparklingLine, RiDeleteBin6Line,
  RiCheckboxCircleLine, RiTimeLine, RiRobot2Line
} from 'react-icons/ri'
import { remindersApi } from '@/lib/api'
import toast from 'react-hot-toast'

export default function RemindersPage() {
  const [reminders, setReminders]   = useState<any[]>([])
  const [loading, setLoading]       = useState(true)
  const [showForm, setShowForm]     = useState(false)
  const [form, setForm]             = useState({ message:'', remind_at:'', type:'once' })

  const fetch = async () => {
    setLoading(true)
    try {
      const data = await remindersApi.list() as any[]
      setReminders(Array.isArray(data) ? data : [])
    } catch { toast.error('Failed to load reminders') }
    finally { setLoading(false) }
  }

  useEffect(() => { fetch() }, [])

  const create = async () => {
    if (!form.message.trim() || !form.remind_at) { toast.error('Fill all fields'); return }
    try {
      const r = await remindersApi.create({
        ...form,
        remind_at: new Date(form.remind_at).toISOString()
      }) as any
      setReminders(prev => [r, ...prev])
      setShowForm(false)
      setForm({ message:'', remind_at:'', type:'once' })
      toast.success('Reminder set!')
    } catch { toast.error('Failed to create reminder') }
  }

  const del = async (id: number) => {
    try {
      await remindersApi.delete(id)
      setReminders(prev => prev.filter(r => r.id !== id))
      toast.success('Reminder deleted')
    } catch { toast.error('Failed') }
  }

  const overdue  = reminders.filter(r => isPast(new Date(r.remind_at)) && !r.is_sent)
  const upcoming = reminders.filter(r => !isPast(new Date(r.remind_at)) && !r.is_sent)
  const sent     = reminders.filter(r => r.is_sent)

  return (
    <div style={{ padding:'24px 28px', overflowY:'auto', height:'100%' }}>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 style={{ fontFamily:'var(--font-display)', fontWeight:800, fontSize:22, letterSpacing:'-.03em' }}>
            Reminders
          </h1>
          <p style={{ fontSize:13, color:'var(--muted)', marginTop:2 }}>
            {upcoming.length} upcoming · {overdue.length} overdue
          </p>
        </div>
        <button className="btn btn-neural" onClick={() => setShowForm(!showForm)}>
          <RiAddLine size={15}/> Add Reminder
        </button>
      </div>

      {/* Create form */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity:0, height:0 }}
            animate={{ opacity:1, height:'auto' }}
            exit={{ opacity:0, height:0 }}
            className="card p-5 mb-6 overflow-hidden">
            <h3 style={{ fontFamily:'var(--font-display)', fontWeight:700, fontSize:15, marginBottom:16 }}>New Reminder</h3>
            <div style={{ display:'grid', gap:14 }}>
              <div>
                <label style={{ fontSize:11, fontWeight:700, color:'var(--muted)', display:'block', marginBottom:6, textTransform:'uppercase', letterSpacing:'.05em' }}>Message</label>
                <input className="input" placeholder="What do you want to be reminded about?"
                  value={form.message} onChange={e => setForm(f => ({...f, message:e.target.value}))}/>
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'1.5fr 1fr', gap:14 }}>
                <div>
                  <label style={{ fontSize:11, fontWeight:700, color:'var(--muted)', display:'block', marginBottom:6, textTransform:'uppercase', letterSpacing:'.05em' }}>Date & Time</label>
                  <input type="datetime-local" className="input"
                    value={form.remind_at} onChange={e => setForm(f => ({...f, remind_at:e.target.value}))}/>
                </div>
                <div>
                  <label style={{ fontSize:11, fontWeight:700, color:'var(--muted)', display:'block', marginBottom:6, textTransform:'uppercase', letterSpacing:'.05em' }}>Type</label>
                  <select className="input" value={form.type} onChange={e => setForm(f => ({...f, type:e.target.value}))}>
                    <option value="once">Once</option>
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button className="btn btn-ghost btn-sm" onClick={() => setShowForm(false)}>Cancel</button>
                <button className="btn btn-neural btn-sm" onClick={create}>Create Reminder</button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Overdue */}
      {overdue.length > 0 && (
        <div className="mb-6">
          <h2 style={{ fontSize:13, fontWeight:700, color:'var(--ember)', textTransform:'uppercase', letterSpacing:'.07em', marginBottom:10, display:'flex', alignItems:'center', gap:6 }}>
            <RiTimeLine size={13}/> Overdue ({overdue.length})
          </h2>
          <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
            {overdue.map((r, i) => (
              <ReminderCard key={r.id} reminder={r} onDelete={del} overdue/>
            ))}
          </div>
        </div>
      )}

      {/* Upcoming */}
      {upcoming.length > 0 && (
        <div className="mb-6">
          <h2 style={{ fontSize:13, fontWeight:700, color:'var(--text)', textTransform:'uppercase', letterSpacing:'.07em', marginBottom:10, display:'flex', alignItems:'center', gap:6 }}>
            <RiBellLine size={13}/> Upcoming ({upcoming.length})
          </h2>
          <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
            {upcoming.map(r => <ReminderCard key={r.id} reminder={r} onDelete={del}/>)}
          </div>
        </div>
      )}

      {reminders.length === 0 && !loading && (
        <div style={{ textAlign:'center', padding:'80px 0' }}>
          <RiBellLine size={40} style={{ color:'var(--dim)', margin:'0 auto 12px' }}/>
          <p style={{ fontSize:16, fontWeight:700, color:'var(--muted)', marginBottom:6 }}>No reminders yet</p>
          <p style={{ fontSize:13, color:'var(--dim)' }}>Create tasks with AI and smart reminders will be suggested automatically</p>
        </div>
      )}
    </div>
  )
}

function ReminderCard({ reminder: r, onDelete, overdue }: { reminder: any; onDelete: (id:number)=>void; overdue?: boolean }) {
  return (
    <motion.div
      initial={{ opacity:0, x:-10 }}
      animate={{ opacity:1, x:0 }}
      className="card px-4 py-3 flex items-center gap-4"
      style={{ borderColor: overdue ? 'rgba(255,124,76,.3)' : undefined, background: overdue ? 'rgba(255,124,76,.04)' : undefined }}>
      <div style={{ width:36, height:36, borderRadius:10, background: overdue ? 'rgba(255,124,76,.15)' : 'rgba(163,230,203,.1)', border:`1px solid ${overdue ? 'rgba(255,124,76,.3)' : 'rgba(163,230,203,.2)'}`, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
        {r.is_ai_created
          ? <RiRobot2Line size={16} style={{ color: overdue ? 'var(--ember)' : 'var(--neural)' }}/>
          : <RiBellLine   size={16} style={{ color: overdue ? 'var(--ember)' : 'var(--neural)' }}/>
        }
      </div>
      <div style={{ flex:1, minWidth:0 }}>
        <p style={{ fontSize:13.5, fontWeight:600, color:'var(--text)', marginBottom:3 }}>{r.message}</p>
        <div className="flex items-center gap-3">
          <span style={{ fontSize:11, color: overdue ? 'var(--ember)' : 'var(--muted)', fontWeight: overdue ? 700 : 400 }}>
            {overdue ? '⚠ ' : ''}
            {format(new Date(r.remind_at), 'PPp')}
          </span>
          <span style={{ fontSize:10, color:'var(--dim)', background:'rgba(255,255,255,.06)', padding:'1px 7px', borderRadius:999 }}>
            {r.type}
          </span>
          {r.is_ai_created && (
            <span style={{ fontSize:10, color:'var(--neural)', display:'flex', alignItems:'center', gap:3 }}>
              <RiSparklingLine size={10}/> AI
            </span>
          )}
        </div>
      </div>
      <button onClick={() => onDelete(r.id)} className="btn btn-ghost btn-sm" style={{ padding:'6px 8px', color:'var(--muted)' }}>
        <RiDeleteBin6Line size={14}/>
      </button>
    </motion.div>
  )
}