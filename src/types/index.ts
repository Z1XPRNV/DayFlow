// ===== User & App =====
export interface UserProfile {
  name: string;
  primaryGoal: string;
  workingHoursStart: string; // "09:00"
  workingHoursEnd: string;   // "17:00"
  energyPattern: 'morning' | 'afternoon' | 'evening' | 'night';
  habitsToBuild: string[];
}

export interface AppSettings {
  theme: 'light' | 'dark' | 'system';
  onboardingCompleted: boolean;
  firstRunDate: string;
}

// ===== Tasks =====
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
export type TaskStatus = 'backlog' | 'today' | 'in-progress' | 'done';
export type TaskCategory = 'work' | 'personal' | 'health' | 'learning' | 'finance' | 'creative';

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  category: TaskCategory;
  dueDate: string | null;   // ISO date string
  dueTime: string | null;   // "HH:mm"
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  order?: number;
}

// ===== Habits =====
export type HabitFrequency = 'daily' | 'weekdays' | 'weekends' | 'custom';

export interface Habit {
  id: string;
  name: string;
  icon: string;       // lucide icon name
  color: string;      // tailwind color name or hex
  frequency: HabitFrequency;
  targetDays: number[]; // 0=Sun, 1=Mon, ..., 6=Sat
  createdAt: string;
}

export interface HabitCompletion {
  id: string;
  habitId: string;
  date: string; // ISO date string (YYYY-MM-DD)
  completedAt: string;
}

export interface HabitWithStats extends Habit {
  currentStreak: number;
  bestStreak: number;
  completionPercentage: number;
  completedToday: boolean;
  weeklyCompletions: boolean[]; // last 7 days
}

// ===== Goals =====
export type GoalStatus = 'active' | 'completed' | 'paused';
export type GoalCategory = 'career' | 'health' | 'learning' | 'financial' | 'personal' | 'creative';

export interface Milestone {
  id: string;
  title: string;
  completed: boolean;
  completedAt: string | null;
}

export interface Goal {
  id: string;
  title: string;
  description: string;
  category: GoalCategory;
  status: GoalStatus;
  targetDate: string;
  milestones: Milestone[];
  createdAt: string;
  updatedAt: string;
}

// ===== Planner =====
export type TimeBlockCategory = 'deep-work' | 'meeting' | 'exercise' | 'personal' | 'study' | 'break';

export interface TimeBlock {
  id: string;
  title: string;
  category: TimeBlockCategory;
  date: string;       // YYYY-MM-DD
  startTime: string;  // "HH:mm"
  endTime: string;    // "HH:mm"
  createdAt: string;
}

// ===== Focus =====
export type FocusTimerStatus = 'idle' | 'running' | 'paused' | 'completed';

export interface ActiveTimerState {
  status: FocusTimerStatus;
  duration: number; // in seconds (e.g. 25 * 60)
  startTimestamp: number | null; // Date.now() when running
  elapsedBeforePause: number; // seconds accumulated before pause/resume
  linkedTaskId: string | null;
}

export interface FocusSession {
  id: string;
  duration: number;      // planned duration in minutes
  actualMinutes: number; // actual minutes focused
  linkedTaskId: string | null;
  linkedGoalId: string | null;
  completedAt: string;
  status?: 'completed' | 'interrupted';
  taskTitle?: string;
}

// ===== Analytics (derived) =====
export interface DailyStats {
  date: string;
  tasksCompleted: number;
  habitsCompleted: number;
  focusMinutes: number;
  totalTasks: number;
  totalHabits: number;
}
