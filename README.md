# DayFlow — Personal Productivity Operating System

A local-first, full-featured personal productivity app built with React, TypeScript, Vite, and Tailwind CSS. All data persists in localStorage with realistic seeded demo data.

![DayFlow](https://img.shields.io/badge/DayFlow-v1.0.0-indigo)

## Quick Start

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | React 18 + TypeScript |
| Build | Vite 8 |
| Styling | Tailwind CSS v4 |
| State | Zustand (localStorage persistence) |
| Routing | React Router v7 |
| Charts | Recharts |
| Drag & Drop | @dnd-kit |
| Icons | Lucide React |
| Dates | date-fns |
| IDs | nanoid |

## Architecture

```
src/
├── main.tsx                    # Entry point
├── App.tsx                     # Router + layout + theme
├── index.css                   # Design tokens + Tailwind
├── types/index.ts              # All TypeScript interfaces
├── lib/
│   ├── constants.ts            # App-wide constants
│   └── utils.ts                # Helpers (cn, dates, scoring)
├── data/seed.ts                # Realistic demo data generator
├── stores/
│   ├── useAppStore.ts          # User profile + settings + theme
│   ├── useTaskStore.ts         # Task CRUD + filters + search
│   ├── useHabitStore.ts        # Habits + completions + streaks
│   ├── useGoalStore.ts         # Goals + milestones + progress
│   ├── usePlannerStore.ts      # Weekly time blocks
│   └── useFocusStore.ts        # Focus session log
├── components/
│   ├── ui/                     # 13 reusable primitives
│   │   ├── Button.tsx
│   │   ├── Input.tsx / Textarea.tsx / Select.tsx
│   │   ├── Modal.tsx / ConfirmDialog.tsx
│   │   ├── Card.tsx / Badge.tsx
│   │   ├── ProgressBar.tsx / ProgressRing.tsx
│   │   ├── Toggle.tsx / SearchInput.tsx
│   │   └── EmptyState.tsx
│   └── layout/                 # App shell
│       ├── Sidebar.tsx
│       ├── TopBar.tsx
│       ├── MobileNav.tsx
│       └── PageShell.tsx
└── pages/
    ├── Onboarding.tsx          # First-run setup flow
    ├── Dashboard.tsx           # Today view + score
    ├── Tasks.tsx               # List + Kanban + DnD
    ├── Habits.tsx              # Tracker + streaks
    ├── Goals.tsx               # Milestones + progress
    ├── Planner.tsx             # Weekly calendar
    ├── Focus.tsx               # Pomodoro timer
    ├── Analytics.tsx           # Charts + trends
    └── Settings.tsx            # Theme + data management
```

## Feature Checklist

### Onboarding
- [x] Multi-step flow (name, goal, hours, energy, habits)
- [x] Skip and repeat from Settings
- [x] Personalized dashboard after completion
- [x] Demo data seeded on completion

### Today Dashboard
- [x] Personalized greeting
- [x] Today Score ring (0–100)
- [x] Today's tasks with quick-add and completion
- [x] Schedule timeline
- [x] Habit streak cards
- [x] Goal progress bars
- [x] Quick-start focus button

### Task System
- [x] List and Board (Kanban) views
- [x] 4 status columns: Backlog, Today, In Progress, Done
- [x] Drag-and-drop between columns
- [x] Priority, category, status, due date filters
- [x] Search
- [x] Add/edit/delete task modal
- [x] Task completion updates analytics

### Habit Tracker
- [x] Create habits with frequency, target days, icon, color
- [x] Mark habits complete for today
- [x] Current streak, best streak, weekly grid, completion %
- [x] 30-day heatmap detail view

### Goals
- [x] Active, Completed, Paused tabs
- [x] Create goals with milestones and target dates
- [x] Toggle milestones → auto-calculate progress
- [x] Visual goal detail with progress ring

### Planner
- [x] Weekly calendar view with time grid
- [x] Create, edit, delete time blocks
- [x] Category color coding
- [x] Week navigation
- [x] Today column highlight

### Focus Mode
- [x] Pomodoro timer (start, pause, resume, reset)
- [x] Presets: 25, 45, 60 minutes
- [x] Link to task or goal
- [x] Session saved to localStorage on completion
- [x] Distraction-free display

### Analytics
- [x] 7-day and 30-day views
- [x] Task completion bar chart
- [x] Focus minutes area chart
- [x] Summary stat cards
- [x] Live data from stores

### Settings
- [x] Light / Dark / System theme
- [x] Profile editing
- [x] Reset demo data
- [x] Restart onboarding
- [x] Export data as JSON
- [x] Import JSON data

### Design & Engineering
- [x] Responsive (mobile, tablet, desktop)
- [x] Dark mode with proper contrast
- [x] Consistent design system (CSS custom properties)
- [x] Accessible focus states
- [x] localStorage persistence (survives refresh)
- [x] Realistic seeded demo data
- [x] Thoughtful empty states
- [x] Zero TypeScript errors
- [x] Clean project organization

## Design System

- **Font**: Inter (Google Fonts)
- **Colors**: Warm neutrals (stone/zinc) + indigo accent
- **Status**: Emerald (success), Amber (warning), Rose (danger)
- **Dark mode**: True dark palette via CSS custom properties + `.dark` class
- **Motion**: 150–200ms transitions, slide-up animations

## Data Persistence

All app data is stored in `localStorage` under these keys:
- `dayflow-app` — User profile and settings
- `dayflow-tasks` — All tasks
- `dayflow-habits` — Habits and completion records
- `dayflow-goals` — Goals and milestones
- `dayflow-planner` — Time blocks
- `dayflow-focus` — Focus session history

## License

MIT
