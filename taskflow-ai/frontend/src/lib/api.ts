import axios from 'axios'

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
})

api.interceptors.request.use(cfg => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

api.interceptors.response.use(
  r => r.data,
  err => {
    if (err.response?.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(err.response?.data || err)
  }
)

// ── Auth ─────────────────────────────────────────────────────────────────
export const authApi = {
  register: (d: any)    => api.post('/api/auth/register', d),
  login:    (d: any)    => api.post('/api/auth/login', d),
  me:       ()          => api.get('/api/auth/me'),
}

// ── Tasks ─────────────────────────────────────────────────────────────────
export const tasksApi = {
  kanban:   (projectId?: number) => api.get('/api/tasks/kanban', { params: { project_id: projectId } }),
  list:     (params?: any)       => api.get('/api/tasks', { params }),
  get:      (id: number)         => api.get(`/api/tasks/${id}`),
  create:   (d: any)             => api.post('/api/tasks', d),
  update:   (id: number, d: any) => api.patch(`/api/tasks/${id}`, d),
  move:     (id: number, d: any) => api.post(`/api/tasks/${id}/move`, d),
  delete:   (id: number)         => api.delete(`/api/tasks/${id}`),
  projects: ()                   => api.get('/api/tasks/projects'),
  createProject: (d: any)        => api.post('/api/tasks/projects', d),
}

// ── AI ─────────────────────────────────────────────────────────────────
export const aiApi = {
  parseTask:       (d: any) => api.post('/api/ai/parse-task', d),
  parseAndCreate:  (d: any) => api.post('/api/ai/parse-and-create', d),
  prioritize:      (d: any) => api.post('/api/ai/prioritize', d),
  chat:            (d: any) => api.post('/api/ai/chat', d),
  smartReminder:   (taskId: number) => api.post(`/api/ai/smart-reminder/${taskId}`),
  dailyBriefing:   ()       => api.get('/api/ai/daily-briefing'),
}

// ── Analytics ─────────────────────────────────────────────────────────────
export const analyticsApi = {
  dashboard: () => api.get('/api/analytics/dashboard'),
}

// ── Reminders ─────────────────────────────────────────────────────────────
export const remindersApi = {
  list:   ()          => api.get('/api/reminders'),
  create: (d: any)    => api.post('/api/reminders', d),
  delete: (id: number)=> api.delete(`/api/reminders/${id}`),
}
