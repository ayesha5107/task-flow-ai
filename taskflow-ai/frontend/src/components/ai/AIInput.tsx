'use client'
import { useState, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { RiSparklingLine, RiSendPlane2Line, RiMicLine } from 'react-icons/ri'
import { aiApi } from '@/lib/api'
import { useStore } from '@/store/useStore'
import toast from 'react-hot-toast'
import TextareaAutosize from 'react-textarea-autosize'

interface Props {
  onTaskCreated?: (task: any) => void
}

const SUGGESTIONS = [
  'Review the PR for authentication by tomorrow 5pm — high priority',
  'Write unit tests for the payment module this week',
  'Schedule team sync every Monday 10am',
  'Fix the critical login bug ASAP',
  'Prepare Q4 roadmap presentation for Friday',
]

export default function AIInput({ onTaskCreated }: Props) {
  const [value, setValue] = useState('')
  const [loading, setLoading] = useState(false)
  const [preview, setPreview] = useState<any>(null)
  const [showSuggestions, setShowSuggestions] = useState(false)
  const { kanban, setKanban, activeProject } = useStore()
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const handleSubmit = useCallback(async () => {
    if (!value.trim() || loading) return
    setLoading(true)
    try {
      const task = await aiApi.parseAndCreate({
        text: value.trim(),
        project_id: activeProject ?? undefined,
      }) as any

      // Update kanban
      const status = task.status || 'todo'
      const updated = { ...kanban, [status]: [task, ...(kanban[status] || [])] }
      setKanban(updated)

      setValue('')
      setPreview(null)
      onTaskCreated?.(task)
      toast.success(`✨ Task created: "${task.title.slice(0, 40)}..."`)
    } catch (e: any) {
      toast.error(e?.detail || 'Failed to create task')
    } finally {
      setLoading(false)
    }
  }, [value, loading, kanban, activeProject])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleSubmit()
  }

  const previewTask = async () => {
    if (!value.trim() || loading) return
    setLoading(true)
    try {
      const result = await aiApi.parseTask({ text: value.trim() }) as any
      setPreview(result)
    } catch { toast.error('Preview failed') }
    finally { setLoading(false) }
  }

  return (
    <div className="relative">
      {/* Main input */}
      <div className="card p-1" style={{ border:'1px solid rgba(163,230,203,.2)', background:'rgba(163,230,203,.03)' }}>
        <div className="flex items-start gap-3 px-3 pt-3 pb-2">
          <div className="mt-1 flex-shrink-0">
            {loading ? (
              <div className="flex gap-1">
                <div className="ai-dot" style={{width:6,height:6}}/>
                <div className="ai-dot ai-dot-delayed" style={{width:6,height:6}}/>
                <div className="ai-dot ai-dot-delayed2" style={{width:6,height:6}}/>
              </div>
            ) : (
              <RiSparklingLine size={17} style={{ color:'var(--neural)', marginTop:1 }} />
            )}
          </div>
          <TextareaAutosize
            ref={textareaRef}
            value={value}
            onChange={e => { setValue(e.target.value); setPreview(null); }}
            onKeyDown={handleKeyDown}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
            placeholder="Describe a task in plain English... (⌘↵ to create)"
            minRows={1}
            maxRows={5}
            className="flex-1 bg-transparent border-none outline-none resize-none text-sm"
            style={{ color:'var(--text)', lineHeight:1.6, fontFamily:'var(--font-body)' }}
          />
        </div>
        <div className="flex items-center justify-between px-3 pb-2.5">
          <span style={{ fontSize:11, color:'var(--dim)' }}>
            {value.length > 0 ? `${value.length} chars · AI will parse priority, due date, tags` : 'Natural language task creation'}
          </span>
          <div className="flex gap-2">
            {value.trim() && (
              <button className="btn btn-ghost btn-sm" onClick={previewTask} disabled={loading}>
                Preview
              </button>
            )}
            <button
              className="btn btn-neural btn-sm"
              onClick={handleSubmit}
              disabled={!value.trim() || loading}>
              <RiSendPlane2Line size={13} />
              {loading ? 'Creating...' : 'Create Task'}
            </button>
          </div>
        </div>
      </div>

      {/* AI Preview */}
      <AnimatePresence>
        {preview && (
          <motion.div
            initial={{ opacity:0, y:-8, scale:.98 }}
            animate={{ opacity:1, y:0, scale:1 }}
            exit={{ opacity:0, y:-8, scale:.98 }}
            className="card mt-2 p-4 animate-fade-in"
            style={{ border:'1px solid rgba(163,230,203,.15)', background:'rgba(163,230,203,.04)' }}>
            <div className="flex items-center gap-2 mb-3">
              <RiSparklingLine size={14} style={{ color:'var(--neural)' }}/>
              <span style={{ fontSize:12, fontWeight:700, color:'var(--neural)', textTransform:'uppercase', letterSpacing:'.06em' }}>
                AI Preview
              </span>
            </div>
            <p style={{ fontWeight:600, fontSize:14, color:'var(--text)', marginBottom:8 }}>{preview.title}</p>
            {preview.description && (
              <p style={{ fontSize:13, color:'var(--muted)', marginBottom:10, lineHeight:1.5 }}>{preview.description}</p>
            )}
            <div className="flex flex-wrap gap-2">
              <span className={`priority-badge priority-${preview.priority}`}>{preview.priority}</span>
              {preview.due_date && (
                <span style={{ fontSize:11, color:'var(--muted)', background:'rgba(255,255,255,.06)', padding:'2px 8px', borderRadius:999, border:'1px solid rgba(255,255,255,.08)' }}>
                  📅 {new Date(preview.due_date).toLocaleDateString()}
                </span>
              )}
              {preview.estimated_hours && (
                <span style={{ fontSize:11, color:'var(--muted)', background:'rgba(255,255,255,.06)', padding:'2px 8px', borderRadius:999, border:'1px solid rgba(255,255,255,.08)' }}>
                  ⏱ {preview.estimated_hours}h
                </span>
              )}
              {preview.tags && preview.tags.split(',').map((t:string) => (
                <span key={t} style={{ fontSize:11, color:'var(--sapp)', background:'rgba(91,141,238,.1)', padding:'2px 8px', borderRadius:999 }}>#{t.trim()}</span>
              ))}
            </div>
            <p style={{ fontSize:11, color:'var(--dim)', marginTop:10, fontStyle:'italic' }}>
              💡 {preview.reasoning}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Suggestions */}
      <AnimatePresence>
        {showSuggestions && !value && (
          <motion.div
            initial={{ opacity:0, y:4 }}
            animate={{ opacity:1, y:0 }}
            exit={{ opacity:0 }}
            className="card mt-1 p-2"
            style={{ border:'1px solid var(--border2)' }}>
            <p style={{ fontSize:11, color:'var(--dim)', padding:'4px 8px 6px', fontWeight:700, textTransform:'uppercase', letterSpacing:'.05em' }}>
              Try these examples
            </p>
            {SUGGESTIONS.map((s, i) => (
              <button
                key={i}
                onClick={() => { setValue(s); setShowSuggestions(false); textareaRef.current?.focus(); }}
                className="w-full text-left px-3 py-2 rounded-lg text-sm transition-colors hover:bg-white/5"
                style={{ color:'var(--muted)', fontSize:12 }}>
                {s}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}