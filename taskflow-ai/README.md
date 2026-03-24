# ⚡ TaskFlow AI — Smart Task Manager

An AI-powered task management system with **natural language task creation**, **intelligent auto-prioritization**, **smart reminders**, and a **Kanban board** with analytics.

---

## 🏗️ Architecture

```
taskflow-ai/
├── backend/                        ← FastAPI + Python
│   ├── app/
│   │   ├── main.py                 ← FastAPI app factory + CORS + middleware
│   │   ├── config.py               ← Pydantic settings
│   │   ├── database.py             ← SQLAlchemy engine + session
│   │   ├── models/
│   │   │   ├── user.py             ← User model (JWT auth, AI credits)
│   │   │   ├── task.py             ← Task + Project (5 statuses, priorities)
│   │   │   ├── reminder.py         ← Smart reminders (once/daily/weekly/AI)
│   │   │   └── ai_log.py           ← AI usage tracking
│   │   ├── schemas/                ← Pydantic request/response models
│   │   ├── routers/
│   │   │   ├── auth.py             ← Register, login, /me
│   │   │   ├── tasks.py            ← CRUD, Kanban board, drag-drop move
│   │   │   ├── ai.py               ← NL parsing, prioritization, chat, briefing
│   │   │   ├── analytics.py        ← Productivity dashboard, velocity, streaks
│   │   │   └── reminders.py        ← Reminder CRUD
│   │   └── services/
│   │       ├── ai_service.py       ← OpenAI GPT-4o-mini integration (4 features)
│   │       ├── redis_service.py    ← Caching, rate limiting, pub/sub
│   │       └── auth_service.py     ← JWT, bcrypt, bearer scheme
│   ├── requirements.txt
│   └── Dockerfile
│
├── frontend/                       ← Next.js 14 + TypeScript
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.tsx          ← Root layout (Syne + DM Sans fonts)
│   │   │   ├── globals.css         ← Full dark design system
│   │   │   ├── (dashboard)/
│   │   │   │   ├── layout.tsx      ← Dashboard shell (Sidebar + AIPanel)
│   │   │   │   ├── kanban/         ← Kanban board (DnD-Kit drag-drop)
│   │   │   │   ├── analytics/      ← Recharts analytics dashboard
│   │   │   │   └── reminders/      ← Reminder manager
│   │   │   ├── login/              ← JWT login page
│   │   │   └── register/           ← Registration page
│   │   ├── components/
│   │   │   ├── layout/Sidebar.tsx  ← Navigation + AI credits meter
│   │   │   ├── ai/AIInput.tsx      ← Natural language task input + live preview
│   │   │   ├── ai/AIPanel.tsx      ← Slide-in AI chat assistant
│   │   │   ├── kanban/TaskCard.tsx ← Draggable task card with AI indicator
│   │   │   ├── kanban/KanbanColumn.tsx ← Droppable Kanban column
│   │   │   └── common/TaskModal.tsx ← Task edit + AI smart reminder modal
│   │   ├── lib/api.ts              ← Axios client for all API endpoints
│   │   ├── store/useStore.ts       ← Zustand (auth, kanban, UI state)
│   │   └── hooks/                  ← Custom React hooks
│   ├── next.config.ts
│   ├── tailwind.config.ts
│   └── Dockerfile
│
└── docker-compose.yml              ← MySQL + Redis + FastAPI + Next.js
```

---

## ⚡ Quick Start — Local Dev

### Prerequisites
- Python 3.11+
- Node.js 20+
- MySQL 8.0+ **or** Docker

### Option A: Pure Local

**1. MySQL**
```bash
mysql -u root -p -e "
  CREATE DATABASE taskflow_ai;
  CREATE USER 'taskflow'@'localhost' IDENTIFIED BY 'taskflow_pass';
  GRANT ALL ON taskflow_ai.* TO 'taskflow'@'localhost';
"
```

**2. Redis** (macOS: `brew install redis && redis-server`)

**3. Backend**
```bash
cd taskflow-ai/backend
python -m venv venv && source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
# Edit .env: set your OPENAI_API_KEY
uvicorn app.main:app --reload --port 8000
```

**4. Frontend**
```bash
cd taskflow-ai/frontend
npm install
npm run dev
```

Open **http://localhost:3000** → Register → Start using!

---

### Option B: Docker (one command)

```bash
cd taskflow-ai
cp backend/.env.example backend/.env
# Edit backend/.env: set OPENAI_API_KEY=sk-your-key

echo "OPENAI_API_KEY=sk-your-key" > .env

docker-compose up --build
```

| Service  | URL                    |
|----------|------------------------|
| Frontend | http://localhost:3000  |
| Backend  | http://localhost:8000  |
| API Docs | http://localhost:8000/api/docs |

---

## 🤖 AI Features

### 1. Natural Language Task Creation
Type in plain English — AI extracts structured data:
```
"Review the authentication PR by tomorrow 3pm — critical, blocks the release"
→ Title: Review authentication PR
→ Priority: critical
→ Due: tomorrow 15:00
→ Tags: review, auth, blocker
→ Estimated: 1h
→ Auto-reminder: 2 hours before
```

### 2. AI Batch Prioritization
Select tasks → AI scores each 0.0–1.0 based on:
- Deadline urgency
- Business impact
- Effort vs. reward ratio
- Dependencies

### 3. AI Chat Assistant
Conversational interface for:
- Creating tasks from natural language
- Planning projects
- Getting productivity advice
- Understanding your workload

### 4. Smart Reminders
AI analyzes task type, effort estimate, and deadline to suggest optimal reminder times.

### 5. Daily Briefing
AI-generated morning summary of today's priorities.

---

## 📡 API Reference

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Login → JWT token |
| GET | `/api/auth/me` | Current user |

### Tasks
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/tasks/kanban` | Grouped by status (board view) |
| GET | `/api/tasks` | Flat list with filters |
| POST | `/api/tasks` | Create task |
| PATCH | `/api/tasks/{id}` | Update task |
| POST | `/api/tasks/{id}/move` | Drag-drop move (status + position) |
| DELETE | `/api/tasks/{id}` | Delete task |
| GET | `/api/tasks/projects` | List projects |
| POST | `/api/tasks/projects` | Create project |

### AI
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/ai/parse-task` | NL → structured task (preview) |
| POST | `/api/ai/parse-and-create` | NL → create task immediately |
| POST | `/api/ai/prioritize` | Batch AI prioritization |
| POST | `/api/ai/chat` | AI assistant conversation |
| POST | `/api/ai/smart-reminder/{id}` | AI-suggested reminder times |
| GET | `/api/ai/daily-briefing` | Morning task summary |

### Analytics
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/analytics/dashboard` | Productivity score, velocity, tag cloud |

### Reminders
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/reminders` | Upcoming reminders |
| POST | `/api/reminders` | Create reminder |
| DELETE | `/api/reminders/{id}` | Delete reminder |

---

## 🧱 Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Frontend | Next.js 14 (App Router) | React SSR framework |
| UI Library | Syne + DM Sans | Display + body fonts |
| Drag & Drop | @dnd-kit/core | Kanban drag-drop |
| Charts | Recharts | Analytics visualization |
| Animation | Framer Motion | Page/component transitions |
| State | Zustand | Global state management |
| Backend | FastAPI | Async REST API |
| ORM | SQLAlchemy 2.0 | Database models |
| Database | MySQL 8.0 | Relational storage |
| Cache | Redis 7 | Caching, rate limits, pub/sub |
| AI | OpenAI GPT-4o-mini | NL parsing, prioritization, chat |
| Auth | JWT (jose) + bcrypt | Secure authentication |
| Task Queue | Celery | Background jobs |

---

## 🔑 Environment Variables

### Backend `.env`
```env
DATABASE_URL=mysql+pymysql://taskflow:taskflow_pass@localhost:3306/taskflow_ai
REDIS_URL=redis://localhost:6379/0
OPENAI_API_KEY=sk-your-key-here      ← Required for AI features
SECRET_KEY=min-32-chars-random-string
CORS_ORIGINS=http://localhost:3000
```

### Frontend `.env.local`
```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

---

## 🎨 Design System

**Fonts:** Syne (display/headings) + DM Sans (body) — loaded via Google Fonts
**Theme:** Deep dark (#060608 background) with neural green (#a3e6cb) as primary accent
**Accents:** Neural green (AI), Ember orange (high priority), Sapphire blue (medium)
**Components:** Custom CSS variables — no Tailwind JIT required for the core system
