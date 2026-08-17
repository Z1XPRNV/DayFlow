# ZeninFlow — Personal Productivity OS (Production Multi-User Edition)

ZeninFlow is a minimalist, local-first, multi-user personal productivity operating system designed for deep work, habit formation, and goal execution.

Powered by **React 19, TypeScript, Vite, Tailwind CSS, Zustand, and Supabase (PostgreSQL with Row Level Security)**.

---

## 🌟 Core Features

- 🎯 **Goal Architecture**: Hierarchical goals with milestone tracking, progress bars, deadlines, and automated status synchronization upon milestone completion.
- ⚡ **Daily Habit Tracker**: Habit frequency schedules (daily, weekdays, custom target days), dynamic streak calculation, weekly completion dots, and detailed history.
- 📋 **Fluid Task Management**: Kanban board with smooth drag-and-drop status workflows and table-style list view with priority, category, and date filtering.
- 📅 **Time-Blocking Planner**: Visual weekly schedule with 15-minute time snapping, grab-anchored drag & drop, and duration resizing.
- ⏱️ **Focus Timer (Deep Work Mode)**: Persistent timestamp-based countdown with presets (25m / 45m / 60m), task linking, and chronological session logging.
- 📊 **Productivity Analytics**: Activity-derived metrics for tasks completed, focus minutes, habit consistency, and goal velocity.
- 🔒 **Multi-User Security & Data Isolation**: Secure Supabase authentication with Row Level Security (RLS) ensuring strict isolation across accounts.
- 🎨 **Calm Aesthetic & Dual Themes**: Refined dark and light themes with system color scheme synchronization.
- 📦 **Data Portability**: JSON export and import for full backup ownership, plus clean demo workspace seeding.

---

## 🛠️ Technology Stack

| Layer | Technology |
|---|---|
| **Frontend Framework** | React 19 + TypeScript |
| **Build Tooling** | Vite 8 + Tailwind CSS 4 |
| **State Management** | Zustand (Optimistic state + memory sync) |
| **Backend & Database** | Supabase (PostgreSQL + Auth + PostgREST) |
| **Security** | PostgreSQL Row Level Security (RLS) |
| **Drag & Drop** | `@dnd-kit/core` |
| **Icons & Visuals** | Lucide React + Recharts |
| **Date Utilities** | `date-fns` |

---

## 🚀 Quick Start (Local Development)

### 1. Prerequisites
- Node.js >= 18.0.0
- npm >= 9.0.0

### 2. Clone and Install Dependencies
```bash
git clone https://github.com/your-username/zeninflow.git
cd zeninflow
npm install
```

### 3. Environment Configuration
Create a `.env` file in the root directory (or copy from `.env.example`):
```bash
cp .env.example .env
```

Add your Supabase project credentials:
```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key-here
```

> **Note**: If run without Supabase credentials, ZeninFlow automatically engages a built-in multi-user mock simulation layer so you can evaluate registration, multi-account isolation, and data management immediately.

### 4. Run Development Server
```bash
npm run dev
```
Open [http://localhost:5173/](http://localhost:5173/) in your browser.

---

## 🗄️ Database Schema & Migrations

The complete SQL schema and Row Level Security policies are located in:
[`supabase/migrations/20260815_initial_schema.sql`](./supabase/migrations/20260815_initial_schema.sql)

### Applying Schema to Supabase:
1. Open your **Supabase Dashboard** → **SQL Editor**.
2. Create a new query and paste the contents of `supabase/migrations/20260815_initial_schema.sql`.
3. Click **Run**.
4. The migration will create:
   - `profiles` (with automatic user provisioning trigger)
   - `tasks`
   - `habits`
   - `habit_completions`
   - `goals`
   - `goal_milestones`
   - `planner_blocks`
   - `focus_sessions`
   - Strict Row Level Security (RLS) policies for each table ensuring `auth.uid() = user_id`.

---

## 🧪 Production Build & Preview

```bash
# Build production bundle with TypeScript checking
npm run build

# Preview production build locally
npm run preview
```

---

## 📖 Additional Documentation
- [Deployment Guide](./DEPLOYMENT.md)
- [Pre-Launch Publication Checklist](./PUBLICATION_CHECKLIST.md)
- [Audit & Security Report](./audit-report.md)

---

## 📄 License
MIT License.
