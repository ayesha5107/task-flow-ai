'use client'
import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import {
  RiFireLine, RiRobot2Line, RiTimeLine, RiTrophyLine,
  RiHeartPulseLine, RiCalendarCheckLine, RiBarChartLine
} from 'react-icons/ri'
import { analyticsApi } from '@/lib/api'
import toast from 'react-hot-toast'

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null
  return (
    <div className="card p-3" style={{ border:'1px solid var(--border2)', minWidth:140 }}>
      <p style={{ fontSize:11, color:'var(--muted)', marginBottom:6 }}>{label}</p>
      {payload.map((p: any) => (
        <div key={p.dataKey} className="flex items-center gap-2">
          <div style={{ width:8, height:8, borderRadius:'50%', background:p.color }}/>
          <span style={{ fontSize:12, color:'var(--text)', fontWeight:600 }}>
            {p.name}: {typeof p.value === 'number' ? p.value.toFixed(p.value < 10 ? 1 : 0) : p.value}
          </span>
        </div>
      ))}
    </div>
  )
}

interface KPIProps { label: string; value: string | number; sub?: string; icon: any; color: string; delay?: number }
function KPICard({ label, value, sub, icon: Icon, color, delay = 0 }: KPIProps) {
  return (
    <motion.div
      initial={{ opacity:0, y:12 }}
      animate={{ opacity:1, y:0 }}
      transition={{ delay }}
      className="card p-5 relative overflow-hidden"
      style={{ borderTop:`3px solid ${color}` }}>
      <div className="flex items-start justify-between mb-3">
        <p style={{ fontSize:11, fontWeight:700, color:'var(--muted)', textTransform:'uppercase', letterSpacing:'.07em' }}>{label}</p>
        <div style={{ width:32, height:32, borderRadius:9, background:`${color}18`, display:'flex', alignItems:'center', justifyContent:'center', border:`1px solid ${color}30` }}>
          <Icon size={15} style={{ color }}/>
        </div>
      </div>
      <p style={{ fontSize:30, fontWeight:800, color:'var(--text)', fontFamily:'var(--font-display)', lineHeight:1 }}>{value}</p>
      {sub && <p style={{ fontSize:12, color:'var(--muted)', marginTop:5 }}>{sub}</p>}
    </motion.div>
  )
}

export default function AnalyticsPage() {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    analyticsApi.dashboard()
      .then((d: any) => setData(d))
      .catch(() => toast.error('Failed to load analytics'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center" style={{ height:'100vh' }}>
        <div className="text-center">
          <div className="flex gap-2 justify-center mb-3">
            <div className="ai-dot"/><div className="ai-dot ai-dot-delayed"/><div className="ai-dot ai-dot-delayed2"/>
          </div>
          <p style={{ color:'var(--muted)', fontSize:13 }}>Computing your analytics...</p>
        </div>
      </div>
    )
  }

  if (!data) return null

  const { productivity_score: ps, kanban_stats: ks, velocity, top_tags } = data
  const scoreColor = ps.score >= 80 ? 'var(--neural)' : ps.score >= 60 ? 'var(--amber)' : 'var(--ember)'

  return (
    <div style={{ padding:'24px 28px', overflowY:'auto', height:'100%' }}>
      <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }}>
        <h1 style={{ fontFamily:'var(--font-display)', fontWeight:800, fontSize:22, letterSpacing:'-.03em', marginBottom:4 }}>
          Analytics Dashboard
        </h1>
        <p style={{ fontSize:13, color:'var(--muted)', marginBottom:28 }}>
          Your productivity insights · updated every 10 min
        </p>
      </motion.div>

      {/* KPI row */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(6,1fr)', gap:14, marginBottom:24 }}>
        <KPICard label="Productivity" value={`${ps.score}%`} sub={ps.label}
          icon={RiHeartPulseLine} color={scoreColor} delay={0}/>
        <KPICard label="Done (total)" value={ks.done} sub={`${ks.completion_rate}% this week`}
          icon={RiCalendarCheckLine} color="var(--neural)" delay={.05}/>
        <KPICard label="In Progress" value={ks.in_progress} sub={`${ks.review} in review`}
          icon={RiBarChartLine} color="var(--amber)" delay={.1}/>
        <KPICard label="Overdue" value={ks.overdue} sub="needs attention"
          icon={RiFireLine} color={ks.overdue > 0 ? 'var(--ember)' : 'var(--neural)'} delay={.15}/>
        <KPICard label="Streak" value={`${data.streak_days}d`} sub="consecutive days"
          icon={RiTrophyLine} color="var(--amber)" delay={.2}/>
        <KPICard label="AI Used" value={data.ai_suggestions_used} sub="suggestions"
          icon={RiRobot2Line} color="var(--sapp)" delay={.25}/>
      </div>

      {/* Velocity + tag cloud */}
      <div style={{ display:'grid', gridTemplateColumns:'1.7fr 1fr', gap:18, marginBottom:18 }}>

        {/* Velocity chart */}
        <motion.div initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }} transition={{ delay:.3 }}
          className="card p-5">
          <h3 style={{ fontFamily:'var(--font-display)', fontWeight:700, fontSize:15, marginBottom:16 }}>
            14-Day Velocity
          </h3>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={velocity} margin={{ top:5, right:5, bottom:0, left:-20 }}>
              <defs>
                <linearGradient id="gCompleted" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#a3e6cb" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#a3e6cb" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="gCreated" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#5b8dee" stopOpacity={0.2}/>
                  <stop offset="95%" stopColor="#5b8dee" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,.04)" vertical={false}/>
              <XAxis dataKey="date" tick={{ fill:'#666', fontSize:10 }} tickLine={false}
                tickFormatter={v => v.slice(5)}/>
              <YAxis tick={{ fill:'#666', fontSize:10 }} tickLine={false} axisLine={false}/>
              <Tooltip content={<CustomTooltip/>}/>
              <Legend wrapperStyle={{ fontSize:11, color:'var(--muted)' }}/>
              <Area type="monotone" dataKey="completed" name="Completed" stroke="#a3e6cb"
                strokeWidth={2} fill="url(#gCompleted)" dot={false}/>
              <Area type="monotone" dataKey="created" name="Created" stroke="#5b8dee"
                strokeWidth={1.5} fill="url(#gCreated)" dot={false} strokeDasharray="4 2"/>
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Kanban distribution */}
        <motion.div initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }} transition={{ delay:.35 }}
          className="card p-5">
          <h3 style={{ fontFamily:'var(--font-display)', fontWeight:700, fontSize:15, marginBottom:16 }}>
            Task Distribution
          </h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart
              data={[
                { name:'Backlog',  count: ks.backlog,      fill:'#52525e' },
                { name:'Todo',     count: ks.todo,         fill:'#5b8dee' },
                { name:'Progress', count: ks.in_progress,  fill:'#f5c542' },
                { name:'Review',   count: ks.review,       fill:'#ff7c4c' },
                { name:'Done',     count: ks.done,         fill:'#a3e6cb' },
              ]}
              margin={{ top:5, right:5, bottom:0, left:-20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,.04)" vertical={false}/>
              <XAxis dataKey="name" tick={{ fill:'#666', fontSize:10 }} tickLine={false}/>
              <YAxis tick={{ fill:'#666', fontSize:10 }} tickLine={false} axisLine={false}/>
              <Tooltip content={<CustomTooltip/>}/>
              <Bar dataKey="count" name="Tasks" radius={[5,5,0,0]}>
                {[
                  { fill:'#52525e'},{ fill:'#5b8dee'},{ fill:'#f5c542'},{ fill:'#ff7c4c'},{ fill:'#a3e6cb'}
                ].map((entry, i) => (
                  <rect key={i} fill={entry.fill}/>
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </motion.div>
      </div>

      {/* Breakdown + Tags */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:18 }}>

        {/* Productivity breakdown */}
        <motion.div initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }} transition={{ delay:.4 }}
          className="card p-5">
          <h3 style={{ fontFamily:'var(--font-display)', fontWeight:700, fontSize:15, marginBottom:16 }}>
            Productivity Breakdown
          </h3>
          <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
            {Object.entries(ps.breakdown).map(([key, val]: any) => {
              const label = key.replace(/_/g,' ').replace(/\b\w/g, (c: string) => c.toUpperCase())
              const pct   = Math.min(100, val)
              const color = val >= 70 ? 'var(--neural)' : val >= 50 ? 'var(--amber)' : 'var(--ember)'
              return (
                <div key={key}>
                  <div className="flex justify-between mb-1.5">
                    <span style={{ fontSize:12, color:'var(--muted)', fontWeight:500 }}>{label}</span>
                    <span style={{ fontSize:12, color, fontWeight:700 }}>{val.toFixed(1)}%</span>
                  </div>
                  <div style={{ height:5, background:'rgba(255,255,255,.06)', borderRadius:3, overflow:'hidden' }}>
                    <motion.div
                      initial={{ width:0 }}
                      animate={{ width:`${pct}%` }}
                      transition={{ duration:.8, delay:.5 }}
                      style={{ height:'100%', background:color, borderRadius:3 }}/>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Focus time today */}
          <div className="mt-5 pt-5" style={{ borderTop:'1px solid var(--border)' }}>
            <div className="flex items-center gap-2">
              <RiTimeLine size={14} style={{ color:'var(--sapp)' }}/>
              <span style={{ fontSize:12, color:'var(--muted)' }}>Focus time today</span>
              <span style={{ marginLeft:'auto', fontWeight:700, color:'var(--sapp)', fontSize:14 }}>
                {data.focus_time_today}h
              </span>
            </div>
            <div className="flex items-center gap-2 mt-2">
              <RiTimeLine size={14} style={{ color:'var(--neural)' }}/>
              <span style={{ fontSize:12, color:'var(--muted)' }}>Avg completion time</span>
              <span style={{ marginLeft:'auto', fontWeight:700, color:'var(--neural)', fontSize:14 }}>
                {data.avg_completion_hours}h
              </span>
            </div>
          </div>
        </motion.div>

        {/* Tag cloud */}
        <motion.div initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }} transition={{ delay:.45 }}
          className="card p-5">
          <h3 style={{ fontFamily:'var(--font-display)', fontWeight:700, fontSize:15, marginBottom:16 }}>
            Top Tags
          </h3>
          {top_tags.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 opacity-40">
              <span style={{ fontSize:32, marginBottom:8 }}>🏷️</span>
              <p style={{ fontSize:13, color:'var(--muted)' }}>No tags used yet</p>
              <p style={{ fontSize:12, color:'var(--dim)' }}>Add tags when creating tasks</p>
            </div>
          ) : (
            <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
              {top_tags.map((tag: any, i: number) => (
                <div key={tag.tag} className="flex items-center gap-3">
                  <span style={{ fontSize:12, color:'var(--sapp)', background:'rgba(91,141,238,.1)', padding:'2px 8px', borderRadius:999, fontWeight:600, minWidth:70, textAlign:'center' }}>
                    #{tag.tag}
                  </span>
                  <div style={{ flex:1, height:5, background:'rgba(255,255,255,.06)', borderRadius:3, overflow:'hidden' }}>
                    <motion.div
                      initial={{ width:0 }}
                      animate={{ width:`${tag.completion_rate}%` }}
                      transition={{ duration:.7, delay:.5 + i * .06 }}
                      style={{ height:'100%', background:`hsl(${160 - i*15},60%,60%)`, borderRadius:3 }}/>
                  </div>
                  <span style={{ fontSize:11, color:'var(--muted)', minWidth:50, textAlign:'right' }}>
                    {tag.count} · {tag.completion_rate}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  )
}