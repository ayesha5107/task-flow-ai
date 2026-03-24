import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface User {
  id: number
  email: string
  full_name: string
  ai_credits: number
  timezone: string
  avatar_url?: string
}

interface AuthState {
  user: User | null
  token: string | null
  setAuth: (user: User, token: string) => void
  clearAuth: () => void
}

interface TaskState {
  kanban: Record<string, any[]>
  setKanban: (data: Record<string, any[]>) => void
  updateTaskInKanban: (task: any) => void
  removeTaskFromKanban: (taskId: number, status: string) => void
}

interface UIState {
  sidebarOpen: boolean
  aiPanelOpen: boolean
  activeProject: number | null
  selectedTask: any | null
  setSidebarOpen: (v: boolean) => void
  setAIPanelOpen: (v: boolean) => void
  setActiveProject: (id: number | null) => void
  setSelectedTask: (task: any | null) => void
}

type Store = AuthState & TaskState & UIState

export const useStore = create<Store>()(
  persist(
    (set, get) => ({
      // Auth
      user:  null,
      token: null,
      setAuth: (user, token) => {
        if (typeof window !== 'undefined') {
          localStorage.setItem('token', token)
          localStorage.setItem('user', JSON.stringify(user))
        }
        set({ user, token })
      },
      clearAuth: () => {
        if (typeof window !== 'undefined') {
          localStorage.removeItem('token')
          localStorage.removeItem('user')
        }
        set({ user: null, token: null })
      },

      // Tasks / Kanban
      kanban: {},
      setKanban: (data) => set({ kanban: data }),
      updateTaskInKanban: (task) => {
        const k = { ...get().kanban }
        for (const col in k) {
          const idx = k[col].findIndex((t: any) => t.id === task.id)
          if (idx !== -1) {
            k[col] = [...k[col]]
            k[col][idx] = task
          }
        }
        set({ kanban: k })
      },
      removeTaskFromKanban: (taskId, status) => {
        const k = { ...get().kanban }
        if (k[status]) {
          k[status] = k[status].filter((t: any) => t.id !== taskId)
          set({ kanban: k })
        }
      },

      // UI
      sidebarOpen:   true,
      aiPanelOpen:   false,
      activeProject: null,
      selectedTask:  null,
      setSidebarOpen:   (v) => set({ sidebarOpen: v }),
      setAIPanelOpen:   (v) => set({ aiPanelOpen: v }),
      setActiveProject: (id) => set({ activeProject: id }),
      setSelectedTask:  (t) => set({ selectedTask: t }),
    }),
    {
      name: 'taskflow-store',
      partialize: (s) => ({ user: s.user, token: s.token, activeProject: s.activeProject }),
    }
  )
)
