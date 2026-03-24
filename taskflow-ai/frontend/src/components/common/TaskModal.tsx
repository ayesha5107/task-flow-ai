'use client'
import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { RiCloseLine, RiSparklingLine, RiCalendarLine, RiTimeLine, RiDeleteBin6Line } from 'react-icons/ri'
import { tasksApi, aiApi } from '@/lib/api'
import { useStore } from '@/store/useStore'
import toast from 'react-hot-toast'
import { format } from 'date-fns'

const PRIORITIES = ['critical','high','medium','low']
const STATUSES   = ['backlog','todo','in_progress','review','done']

interface Props {
  task: any
  onClose: () => void
  onUpdated?: (task: any) => void
  onDeleted?: (task: any) => void
}

export default function TaskModal({ task, onClose, onUpdated, onDeleted }: Props) {
  const [form, setForm] = useState({ ...task })
  const [saving, setSaving] = useState(false)
  const [aiLoading, setAiLoading] = useState(false)
  const [reminder, setReminder] = useState<any>(null)
  const { updateTaskInKanban, removeTaskFromKanban } = useStore()
  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }))

  const save = async () => {
    setSaving(true)
    try {
      const updated = await tasksApi.update(task.id, {
        title:          form.title,
        description:    form.description,
        priority:       form.priority,
        status:         form.status,
        tags:           form.tags,
        due_date:       form.due_date || null,
        estimated_hours:parseFloat(form.estimated_hours) || 1,
        completion_pct: parseInt(form.completion_pct) || 0,
      }) as any
      updateTaskInKanban(updated)
      onUpdated?.(updated)
      toast.success('Task updated')
      onClose()
    } catch { toast.error('Update failed') }
    finally { setSaving(false) }
  }

  const del = async () => {
    if (!confirm('Delete this task?')) return
    try {
      await tasksApi.delete(task.id)
      removeTaskFromKanban(task.id, task.status)
      onDeleted?.(task)
      toast.success('Task deleted')
      onClose()
    } catch { toast.error('Delete failed') }
  }

  const getSmartReminder = async () => {
    setAiLoading(true)
    try {
      const r = await aiApi.smartReminder(task.id) as any
      setReminder(r)
      toast.success('AI reminder suggested!')
    } catch { toast.error('Failed') }
    finally { setAiLoading(false) }
  }

  return (
    <div className="modal-backdrop" onClick={e => { if (e.target===e.currentTarget) onClose() }}>
      <motion.div initial={{ opacity:0, scale:.95, y:10 }} animate={{ opacity:1, scale:1, y:0 }}
        exit={{ opacity:0, scale:.95 }} className="modal" style={{ maxWidth:600 }}>

        <div className="flex items-center justify-between p-5 border-b" style={{ borderColor:'var(--border)' }}>
          <div className="flex items-center gap-2">
            {task.is_ai_created && <RiSparklingLine size={15} style={{ color:'var(--neural)' }}/>}
            <h2 style={{ fontFamily:'var(--font-display)', fontWeight:700, fontSize:17 }}>Edit Task</h2>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose} style={{ padding:'6px' }}><RiCloseLine size={18}/></button>
        </div>

        <div className="p-5 flex flex-col gap-4">
          {/* Title */}
          <div>
            <label className="block mb-1.5" style={{ fontSize:11, fontWeight:700, color:'var(--muted)', textTransform:'uppercase', letterSpacing:'.06em' }}>Title</label>
            <input className="input" value={form.title} onChange={e => set('title', e.target.value)}/>
          </div>

          {/* Description */}
          <div>
            <label className="block mb-1.5" style={{ fontSize:11, fontWeight:700, color:'var(--muted)', textTransform:'uppercase', letterSpacing:'.06em' }}>Description</label>
            <textarea className="input" rows={3} style={{ resize:'vertical' }}
              value={form.description || ''} onChange={e => set('description', e.target.value)}/>
          </div>

          {/* Priority + Status row */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block mb-1.5" style={{ fontSize:11, fontWeight:700, color:'var(--muted)', textTransform:'uppercase', letterSpacing:'.06em' }}>Priority</label>
              <select className="input" value={form.priority} onChange={e => set('priority', e.target.value)}>
                {PRIORITIES.map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase()+p.slice(1)}</option>)}
              </select>
            </div>
            <div>
              <label className="block mb-1.5" style={{ fontSize:11, fontWeight:700, color:'var(--muted)', textTransform:'uppercase', letterSpacing:'.06em' }}>Status</label>
              <select className="input" value={form.status} onChange={e => set('status', e.target.value)}>
                {STATUSES.map(s => <option key={s} value={s}>{s.replace('_',' ').replace(/\b\w/g, c=>c.toUpperCase())}</option>)}
              </select>
            </div>
          </div>

          {/* Due date + Hours */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block mb-1.5" style={{ fontSize:11, fontWeight:700, color:'var(--muted)', textTransform:'uppercase', letterSpacing:'.06em' }}>Due Date</label>
              <input type="datetime-local" className="input"
                value={form.due_date ? new Date(form.due_date).toISOString().slice(0,16) : ''}
                onChange={e => set('due_date', e.target.value ? new Date(e.target.value).toISOString() : null)}/>
            </div>
            <div>
              <label className="block mb-1.5" style={{ fontSize:11, fontWeight:700, color:'var(--muted)', textTransform:'uppercase', letterSpacing:'.06em' }}>Estimated Hours</label>
              <input type="number" className="input" min={0.25} step={0.25}
                value={form.estimated_hours} onChange={e => set('estimated_hours', e.target.value)}/>
            </div>
          </div>

          {/* Tags */}
          <div>
            <label className="block mb-1.5" style={{ fontSize:11, fontWeight:700, color:'var(--muted)', textTransform:'uppercase', letterSpacing:'.06em' }}>Tags (comma separated)</label>
            <input className="input" value={form.tags || ''} onChange={e => set('tags', e.target.value)} placeholder="design, backend, urgent"/>
          </div>

          {/* AI Reasoning */}
          {task.ai_reasoning && (
            <div className="rounded-xl p-3" style={{ background:'rgba(163,230,203,.05)', border:'1px solid rgba(163,230,203,.15)' }}>
              <div className="flex items-center gap-1.5 mb-1.5">
                <RiSparklingLine size={12} style={{ color:'var(--neural)' }}/>
                <span style={{ fontSize:10, fontWeight:700, color:'var(--neural)', textTransform:'uppercase', letterSpacing:'.06em' }}>AI Reasoning</span>
              </div>
              <p style={{ fontSize:12, color:'var(--muted)', lineHeight:1.5 }}>{task.ai_reasoning}</p>
            </div>
          )}

          {/* Smart Reminder suggestion */}
          {reminder && (
            <div className="rounded-xl p-3" style={{ background:'rgba(91,141,238,.05)', border:'1px solid rgba(91,141,238,.15)' }}>
              <p style={{ fontSize:12, color:'var(--sapp)', fontWeight:600 }}>Suggested reminder: {reminder.primary_reminder && format(new Date(reminder.primary_reminder), 'PPp')}</p>
              <p style={{ fontSize:11, color:'var(--muted)', marginTop:4 }}>{reminder.reasoning}</p>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between px-5 pb-5">
          <div className="flex gap-2">
            <button className="btn btn-ghost btn-sm" onClick={getSmartReminder} disabled={aiLoading}>
              <RiSparklingLine size={13}/>{aiLoading ? 'Generating...' : 'Smart Reminder'}
            </button>
            <button className="btn btn-sm" onClick={del}
              style={{ background:'rgba(240,96,144,.1)', color:'var(--rose)', border:'1px solid rgba(240,96,144,.2)' }}>
              <RiDeleteBin6Line size={13}/> Delete
            </button>
          </div>
          <div className="flex gap-2">
            <button className="btn btn-ghost btn-sm" onClick={onClose}>Cancel</button>
            <button className="btn btn-neural btn-sm" onClick={save} disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  )
}