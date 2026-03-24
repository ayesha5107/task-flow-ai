'use client'
import { memo } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { motion } from 'framer-motion'
import { RiCalendarLine, RiTimeLine, RiSparklingLine, RiMoreLine } from 'react-icons/ri'
import { format, isAfter, isBefore, addHours } from 'date-fns'
import { useStore } from '@/store/useStore'

const PRIORITY_COLORS: Record<string, string> = {
  critical: 'var(--rose)',
  high:     'var(--ember)',
  medium:   'var(--sapp)',
  low:      'var(--dim)',
}

interface Props {
  task: any
  overlay?: boolean
}

const TaskCard = memo(function TaskCard({ task, overlay }: Props) {
  const { setSelectedTask } = useStore()
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    data: { task },
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  }

  const isOverdue = task.due_date && isBefore(new Date(task.due_date), new Date()) && task.status !== 'done'
  const dueColor  = isOverdue ? 'var(--rose)' : 'var(--muted)'

  const tags = task.tags ? task.tags.split(',').map((t: string) => t.trim()).filter(Boolean) : []

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`task-card animate-fade-up ${overlay ? 'shadow-2xl' : ''}`}
      onClick={() => setSelectedTask(task)}>

      {/* AI indicator strip */}
      {task.is_ai_created && <div className="task-card-ai-indicator"/>}

      {/* Header */}
      <div className="flex items-start justify-between gap-2 mb-2" style={{ paddingLeft: task.is_ai_created ? 8 : 0 }}>
        <p style={{ fontSize:13.5, fontWeight:600, color:'var(--text)', lineHeight:1.4, flex:1 }}>
          {task.title}
        </p>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          {task.is_ai_created && (
            <RiSparklingLine size={12} style={{ color:'var(--neural)', opacity:.7 }} title="AI created"/>
          )}
        </div>
      </div>

      {/* Description snippet */}
      {task.description && (
        <p style={{ fontSize:12, color:'var(--muted)', lineHeight:1.5, marginBottom:8, overflow:'hidden', display:'-webkit-box', WebkitLineClamp:2, WebkitBoxOrient:'vertical' }}>
          {task.description}
        </p>
      )}

      {/* Tags */}
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-2.5">
          {tags.slice(0,3).map((t:string) => (
            <span key={t} style={{ fontSize:10, color:'var(--sapp)', background:'rgba(91,141,238,.1)', padding:'1px 6px', borderRadius:999, fontWeight:600 }}>
              #{t}
            </span>
          ))}
          {tags.length > 3 && <span style={{ fontSize:10, color:'var(--dim)' }}>+{tags.length-3}</span>}
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between">
        <span className={`priority-badge priority-${task.priority}`}>
          {task.priority}
        </span>
        <div className="flex items-center gap-2.5">
          {task.estimated_hours > 0 && (
            <span className="flex items-center gap-1" style={{ fontSize:11, color:'var(--dim)' }}>
              <RiTimeLine size={11}/>{task.estimated_hours}h
            </span>
          )}
          {task.due_date && (
            <span className="flex items-center gap-1" style={{ fontSize:11, color: dueColor, fontWeight: isOverdue ? 700 : 400 }}>
              <RiCalendarLine size={11}/>
              {format(new Date(task.due_date), 'MMM d')}
              {isOverdue && ' ⚠'}
            </span>
          )}
        </div>
      </div>

      {/* AI Priority bar */}
      {task.ai_priority > 0 && (
        <div style={{ marginTop:8, height:2, background:'rgba(255,255,255,.06)', borderRadius:1, overflow:'hidden' }}>
          <div style={{
            width:`${task.ai_priority * 100}%`,
            height:'100%',
            background: `linear-gradient(90deg,${PRIORITY_COLORS[task.priority] || 'var(--sapp)'},transparent)`,
            borderRadius:1,
          }}/>
        </div>
      )}
    </div>
  )
})

export default TaskCard