'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { AnimatePresence } from 'framer-motion'
import Sidebar from '@/components/layout/Sidebar'
import AIPanel from '@/components/ai/AIPanel'
import { useStore } from '@/store/useStore'

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, aiPanelOpen } = useStore()
  const router = useRouter()

  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
    if (!token) router.push('/login')
  }, [])

  if (!user) return null

  return (
    <div style={{ display:'flex', height:'100vh', overflow:'hidden' }}>
      <Sidebar />
      <main style={{ flex:1, overflow:'auto', display:'flex', flexDirection:'column' }}>
        {children}
      </main>
      <AnimatePresence>
        {aiPanelOpen && <AIPanel />}
      </AnimatePresence>
    </div>
  )
}