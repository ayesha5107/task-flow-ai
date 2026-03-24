'use client'
import { useEffect, useState, useCallback } from 'react'
import {
  DndContext, DragEndEvent, DragOverEvent, DragOverlay,
  DragStartEvent, PointerSensor, useSensor, useSensors,
  closestCorners
} from '@dnd-kit/core'
import { arrayMove } from '@dnd-kit/sortable'
import { motion, AnimatePresence } from 'framer-motion'
import {
  RiAddLine, RiRefreshLine, RiSparklingLine,
  RiRobot2Line, RiLayoutColumnLine, RiSearch2Line
} from 'react-icons/ri'
import { tasksApi, aiApi } from '@/lib/api'
import { useStore } from '@/store/useStore'
import KanbanColumn from '@/components/kanban/KanbanColumn'
import TaskCard from '@/components/kanban/TaskCard'
import AIInput from '@/components/ai/AIInput'
import TaskModal from '@/components/common/TaskModal'
import toast from 'react-hot-toast'

const COLUMNS = ['backlog','todo','in_progress','review','done']

export default function KanbanPage() {
  const { kanban, setKanban, activeProject, selectedTask, setSelectedTask } = useStore()
  const [loading, setLoading]       = useState(true)
  const [dragging, setDragging]     = useState<any>(null)
  const [showAIInput, setShowAIInput] = useState(true)
  const [prioritizing, setPrioritizing] = useState(false)
  const [search, setSearch]         = useState('')
  const [briefing, setBriefing]     = useState<string | null>(null)

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint:{ distance:8 } }))

  const fetchKanban = useCallback(async () => {
    setLoading(true)
    try {
      const data = await tasksApi.kanban(activeProject ?? undefined) as any
      setKanban(data)
    } catch { toast.error('Failed to load tasks') }
    finally { setLoading(false) }
  }, [activeProject])

  useEffect(() => { fetchKanban() }, [fetchKanban])

  useEffect(() => {
    aiApi.dailyBriefing().then((r: any) => setBriefing(r.briefing)).catch(() => {})
  }, [])

  const handleDragStart = (e: DragStartEvent) => {
    const task = (e.active.data.current as any)?.task
    setDragging(task)
  }

  const handleDragEnd = async (e: DragEndEvent) => {
    setDragging(null)
    const { active, over } = e
    if (!over) return

    const taskId    = active.id as number
    const overId    = over.id
    const task      = Object.values(kanban).flat().find((t: any) => t.id === taskId) as any
    if (!task) return

    // Determine destination column
    const destCol   = COLUMNS.includes(String(overId)) ? String(overId) : task.status
    const srcCol    = task.status

    if (destCol === srcCol && taskId === overId) return

    // Optimistic update
    const updated = { ...kanban }
    updated[srcCol]  = (updated[srcCol] || []).filter((t: any) => t.id !== taskId)
    const destTasks  = [...(updated[destCol] || [])]
    const insertIdx  = destTasks.findIndex((t: any) => t.id === overId)
    const pos        = insertIdx === -1 ? destTasks.length : insertIdx
    const newTask    = { ...task, status: destCol }
    destTasks.splice(pos, 0, newTask)
    updated[destCol] = destTasks
    setKanban(updated)

    try {
      await tasksApi.move(taskId, { status: destCol, position: pos })
    } catch {
      toast.error('Move failed')
      fetchKanban()
    }
  }

  const handleAIPrioritize = async () => {
    const allTasks = Object.values(kanban).flat() as any[]
    const active   = allTasks.filter(t => t.status !== 'done')
    if (!active.length) { toast('No active tasks to prioritize'); return }
    setPrioritizing(true)
    try {
      const result = await aiApi.prioritize({ task_ids: active.map((t:any)=>t.id) }) as any
      await fetchKanban()
      toast.success(`✨ ${result.tasks.length} tasks prioritized by AI`)
    } catch { toast.error('Prioritization failed') }
    finally { setPrioritizing(false) }
  }

  const filteredKanban = search
    ? Object.fromEntries(
        Object.entries(kanban).map(([col, tasks]) => [
          col,
          (tasks as any[]).filter(t =>
            t.title.toLowerCase().includes(search.toLowerCase()) ||
            (t.tags || '').toLowerCase().includes(search.toLowerCase())
          )
        ])
      )
    : kanban

  const totalTasks = Object.values(kanban).flat().length
  const doneTasks  = (kanban.done || []).length

  return (
    <div style={{ display:'flex', flexDirection:'column', height:'100%', overflow:'hidden' }}>

      {/* Header */}
      <div style={{ padding:'20px 24px 0', borderBottom:'1px solid var(--border)', background:'var(--surface)', flexShrink:0 }}>

        {/* Briefing bar */}
        <AnimatePresence>
          {briefing && (
            <motion.div
              initial={{ opacity:0, height:0 }}
              animate={{ opacity:1, height:'auto' }}
              exit={{ opacity:0, height:0 }}
              className="mb-4 rounded-xl px-4 py-2.5 flex items-start gap-3"
              style={{ background:'rgba(163,230,203,.06)', border:'1px solid rgba(163,230,203,.15)' }}>
              <RiSparklingLine size={15} style={{ color:'var(--neural)', marginTop:1, flexShrink:0 }}/>
              <p style={{ fontSize:13, color:'var(--muted)', lineHeight:1.5 }}>{briefing}</p>
              <button onClick={() => setBriefing(null)}
                style={{ marginLeft:'auto', color:'var(--dim)', background:'none', border:'none', cursor:'pointer', fontSize:16, flexShrink:0 }}>×</button>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 style={{ fontFamily:'var(--font-display)', fontWeight:800, fontSize:22, letterSpacing:'-.03em', color:'var(--text)' }}>
              Kanban Board
            </h1>
            <p style={{ fontSize:13, color:'var(--muted)', marginTop:2 }}>
              {totalTasks} tasks · {doneTasks} completed
              {totalTasks > 0 && ` · ${Math.round(doneTasks/totalTasks*100)}% done`}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Search */}
            <div style={{ position:'relative' }}>
              <RiSearch2Line size={14} style={{ position:'absolute', left:10, top:'50%', transform:'translateY(-50%)', color:'var(--dim)' }}/>
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search tasks..."
                className="input"
                style={{ paddingLeft:30, width:180, height:34, fontSize:12 }}
              />
            </div>

            <button className="btn btn-ghost btn-sm" onClick={fetchKanban}>
              <RiRefreshLine size={14} style={{ animation: loading ? 'spin .7s linear infinite' : 'none' }}/>
            </button>

            <button
              className="btn btn-sm"
              onClick={handleAIPrioritize}
              disabled={prioritizing}
              style={{ background:'rgba(163,230,203,.1)', color:'var(--neural)', border:'1px solid rgba(163,230,203,.2)' }}>
              <RiSparklingLine size={13}/>
              {prioritizing ? 'Prioritizing...' : 'AI Prioritize'}
            </button>

            <button
              className="btn btn-neural btn-sm"
              onClick={() => setShowAIInput(!showAIInput)}>
              <RiAddLine size={14}/>
              New Task
            </button>
          </div>
        </div>

        {/* AI Input */}
        <AnimatePresence>
          {showAIInput && (
            <motion.div
              initial={{ opacity:0, height:0 }}
              animate={{ opacity:1, height:'auto' }}
              exit={{ opacity:0, height:0 }}
              className="pb-4">
              <AIInput onTaskCreated={() => fetchKanban()}/>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Kanban columns */}
      {loading ? (
        <div className="flex-1 flex items-center justify-center">
          <div style={{ textAlign:'center' }}>
            <div style={{ display:'flex', gap:6, justifyContent:'center', marginBottom:12 }}>
              <div className="ai-dot"/>
              <div className="ai-dot ai-dot-delayed"/>
              <div className="ai-dot ai-dot-delayed2"/>
            </div>
            <p style={{ fontSize:13, color:'var(--muted)' }}>Loading your tasks...</p>
          </div>
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}>
          <div style={{
            flex:1, overflow:'auto',
            display:'flex', gap:16,
            padding:'20px 24px',
            alignItems:'flex-start',
          }}>
            {COLUMNS.map(col => (
              <KanbanColumn
                key={col}
                id={col}
                tasks={filteredKanban[col] || []}
                onAddTask={() => setShowAIInput(true)}
              />
            ))}
          </div>
          <DragOverlay>
            {dragging && <TaskCard task={dragging} overlay/>}
          </DragOverlay>
        </DndContext>
      )}

      {/* Task detail modal */}
      <AnimatePresence>
        {selectedTask && (
          <TaskModal
            task={selectedTask}
            onClose={() => setSelectedTask(null)}
            onUpdated={() => fetchKanban()}
            onDeleted={() => fetchKanban()}
          />
        )}
      </AnimatePresence>

      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  )
}