'use client'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { RiAddLine } from 'react-icons/ri'
import TaskCard from './TaskCard'

const COL_CONFIG: Record<string, { label: string; color: string; emoji: string }> = {
  backlog:     { label:'Backlog',     color:'#7070a0', emoji:'📥' },
  todo:        { label:'To Do',       color:'#5b8dee', emoji:'📋' },
  in_progress: { label:'In Progress', color:'#f5c542', emoji:'⚡' },
  review:      { label:'Review',      color:'#ff7c4c', emoji:'🔍' },
  done:        { label:'Done',        color:'#a3e6cb', emoji:'✅' },
}

interface Props {
  id: string
  tasks: any[]
  onAddTask?: () => void
}

export default function KanbanColumn({ id, tasks, onAddTask }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id })
  const cfg = COL_CONFIG[id] || { label: id, color:'#666', emoji:'📌' }

  return (
    <div
      className="kanban-col"
      style={{
        borderColor: isOver ? `${cfg.color}44` : undefined,
        boxShadow:   isOver ? `0 0 0 1px ${cfg.color}33` : undefined,
        transition: 'border-color .15s, box-shadow .15s',
      }}>

      {/* Column header */}
      <div className="kanban-col-header">
        <div className="flex items-center gap-2">
          <span style={{ fontSize:15 }}>{cfg.emoji}</span>
          <span style={{ fontSize:13, fontWeight:700, color:'var(--text)', fontFamily:'var(--font-display)' }}>
            {cfg.label}
          </span>
          <span style={{
            fontSize:11, fontWeight:700,
            background:`${cfg.color}22`, color:cfg.color,
            padding:'1px 7px', borderRadius:999, border:`1px solid ${cfg.color}33`
          }}>
            {tasks.length}
          </span>
        </div>
        {id === 'todo' && (
          <button className="btn btn-ghost btn-sm" onClick={onAddTask} style={{ padding:'4px 8px' }}>
            <RiAddLine size={14}/>
          </button>
        )}
      </div>

      {/* Cards */}
      <div ref={setNodeRef} className="kanban-col-body">
        <SortableContext items={tasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
          {tasks.map(task => <TaskCard key={task.id} task={task}/>)}
        </SortableContext>

        {tasks.length === 0 && (
          <div className="flex flex-col items-center justify-center py-8 gap-2 opacity-40">
            <span style={{ fontSize:24 }}>✨</span>
            <p style={{ fontSize:12, color:'var(--dim)' }}>Drop tasks here</p>
          </div>
        )}
      </div>
    </div>
  )
}