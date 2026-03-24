'use client'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import {
  RiKanbanView, RiBarChartLine, RiBellLine,
  RiRobot2Line, RiLogoutBoxLine, RiSettings3Line,
  RiFlashlightLine, RiFolderLine,
} from 'react-icons/ri'
import { useStore } from '@/store/useStore'
import toast from 'react-hot-toast'

const NAV = [
  { href: '/kanban',    icon: RiKanbanView,    label: 'Kanban Board' },
  { href: '/analytics', icon: RiBarChartLine,  label: 'Analytics'    },
  { href: '/reminders', icon: RiBellLine,      label: 'Reminders'    },
]

export default function Sidebar() {
  const { user, clearAuth, aiPanelOpen, setAIPanelOpen } = useStore()
  const path = usePathname()

  return (
    <aside className="sidebar">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-[var(--border)] flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center"
          style={{ background: 'linear-gradient(135deg,#a3e6cb,#5b8dee)' }}>
          <RiFlashlightLine size={16} style={{ color: '#060608' }} />
        </div>
        <div>
          <p style={{ fontFamily:'var(--font-display)', fontWeight:800, fontSize:15, color:'#e8e8f0', letterSpacing:'-.02em' }}>
            TaskFlow <span style={{ color:'var(--neural)' }}>AI</span>
          </p>
          <p style={{ fontSize:10, color:'var(--dim)', fontWeight:500 }}>Smart Manager</p>
        </div>
      </div>

      {/* AI Credits */}
      <div className="mx-3 my-3 px-3 py-2.5 rounded-xl" style={{ background:'rgba(163,230,203,.06)', border:'1px solid rgba(163,230,203,.15)' }}>
        <div className="flex items-center justify-between mb-1.5">
          <span style={{ fontSize:11, color:'var(--neural)', fontWeight:700 }}>AI Credits</span>
          <span style={{ fontSize:11, color:'var(--neural)', fontWeight:700 }}>{user?.ai_credits ?? 1000}</span>
        </div>
        <div style={{ height:4, background:'rgba(255,255,255,.08)', borderRadius:2, overflow:'hidden' }}>
          <div style={{ width:`${Math.min(100, ((user?.ai_credits ?? 1000)/1000)*100)}%`, height:'100%', background:'linear-gradient(90deg,var(--neural),var(--sapp))', borderRadius:2 }}/>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-2 flex flex-col gap-1 overflow-y-auto">
        {NAV.map(({ href, icon: Icon, label }) => {
          const active = path.startsWith(href)
          return (
            <Link key={href} href={href} className={`sidebar-nav-item ${active ? 'active' : ''}`}>
              <Icon size={17} />
              <span>{label}</span>
            </Link>
          )
        })}

        {/* AI Panel Toggle */}
        <button
          onClick={() => setAIPanelOpen(!aiPanelOpen)}
          className={`sidebar-nav-item w-full ${aiPanelOpen ? 'active' : ''}`}>
          <RiRobot2Line size={17} />
          <span>AI Assistant</span>
          {aiPanelOpen && (
            <span className="ml-auto">
              <span className="ai-dot" style={{ width:6, height:6 }}/>
            </span>
          )}
        </button>
      </nav>

      {/* User footer */}
      <div className="px-3 py-4 border-t" style={{ borderColor:'var(--border)' }}>
        <div className="flex items-center gap-3 mb-2">
          <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold"
            style={{ background:'linear-gradient(135deg,var(--ember),var(--rose))', color:'#fff' }}>
            {(user?.full_name || 'U').charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p style={{ fontSize:13, fontWeight:600, color:'var(--text)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
              {user?.full_name}
            </p>
            <p style={{ fontSize:11, color:'var(--muted)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
              {user?.email}
            </p>
          </div>
        </div>
        <button
          onClick={() => { clearAuth(); toast.success('Logged out'); window.location.href='/login'; }}
          className="sidebar-nav-item w-full" style={{ color:'var(--muted)' }}>
          <RiLogoutBoxLine size={15} />
          <span>Log out</span>
        </button>
      </div>
    </aside>
  )
}