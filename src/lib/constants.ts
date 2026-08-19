import type { TaskPriority, TaskCategory, TaskStatus, GoalCategory, GoalStatus, TimeBlockCategory, HabitFrequency, HabitDurationPreset } from '../types';

// ===== Task =====
export const TASK_PRIORITIES: { value: TaskPriority; label: string; color: string }[] = [
  { value: 'urgent', label: 'Urgent', color: '#ef4444' },
  { value: 'high', label: 'High', color: '#f97316' },
  { value: 'medium', label: 'Medium', color: '#eab308' },
  { value: 'low', label: 'Low', color: '#6b7280' },
];

export const TASK_STATUSES: { value: TaskStatus; label: string }[] = [
  { value: 'backlog', label: 'Backlog' },
  { value: 'today', label: 'Today' },
  { value: 'in-progress', label: 'In Progress' },
  { value: 'done', label: 'Done' },
];

export const TASK_CATEGORIES: { value: TaskCategory; label: string; color: string }[] = [
  { value: 'work', label: 'Work', color: '#6366f1' },
  { value: 'personal', label: 'Personal', color: '#8b5cf6' },
  { value: 'health', label: 'Health', color: '#10b981' },
  { value: 'learning', label: 'Learning', color: '#0ea5e9' },
  { value: 'finance', label: 'Finance', color: '#f59e0b' },
  { value: 'creative', label: 'Creative', color: '#ec4899' },
];

// ===== Goal =====
export const GOAL_CATEGORIES: { value: GoalCategory; label: string; color: string }[] = [
  { value: 'career', label: 'Career', color: '#6366f1' },
  { value: 'health', label: 'Health', color: '#10b981' },
  { value: 'learning', label: 'Learning', color: '#0ea5e9' },
  { value: 'financial', label: 'Financial', color: '#f59e0b' },
  { value: 'personal', label: 'Personal', color: '#8b5cf6' },
  { value: 'creative', label: 'Creative', color: '#ec4899' },
];

export const GOAL_STATUSES: { value: GoalStatus; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
  { value: 'paused', label: 'Paused' },
];

// ===== Planner =====
export const TIME_BLOCK_CATEGORIES: { value: TimeBlockCategory; label: string; color: string; bg: string }[] = [
  { value: 'deep-work', label: 'Deep Work', color: '#6366f1', bg: '#eef2ff' },
  { value: 'meeting', label: 'Meeting', color: '#f59e0b', bg: '#fffbeb' },
  { value: 'exercise', label: 'Exercise', color: '#10b981', bg: '#ecfdf5' },
  { value: 'personal', label: 'Personal', color: '#8b5cf6', bg: '#f5f3ff' },
  { value: 'study', label: 'Study', color: '#0ea5e9', bg: '#f0f9ff' },
  { value: 'break', label: 'Break', color: '#6b7280', bg: '#f9fafb' },
];

// ===== Habits =====
export const HABIT_FREQUENCIES: { value: HabitFrequency; label: string }[] = [
  { value: 'daily', label: 'Every day' },
  { value: 'weekdays', label: 'Weekdays' },
  { value: 'weekends', label: 'Weekends' },
  { value: 'custom', label: 'Custom days' },
];

export const HABIT_DURATION_PRESETS: { value: HabitDurationPreset; label: string; days: number | null }[] = [
  { value: '7d', label: '7 days', days: 7 },
  { value: '15d', label: '15 days', days: 15 },
  { value: '30d', label: '30 days', days: 30 },
  { value: '3m', label: '3 months', days: 90 },
  { value: '1y', label: '1 year', days: 365 },
  { value: 'none', label: 'No end date', days: null },
  { value: 'custom', label: 'Custom', days: null },
];

export const HABIT_SCHEDULE_DURATIONS: { value: number; label: string }[] = [
  { value: 15, label: '15 min' },
  { value: 30, label: '30 min' },
  { value: 45, label: '45 min' },
  { value: 60, label: '1 hour' },
  { value: 90, label: '1.5 hours' },
];

export const HABIT_ICONS = [
  'Activity', 'Book', 'Brain', 'Coffee', 'Dumbbell',
  'Heart', 'Leaf', 'Moon', 'Music', 'Pencil',
  'Run', 'Smile', 'Sun', 'Target', 'Timer',
  'Trophy', 'Zap', 'Droplets', 'Apple', 'Flame',
];

export const HABIT_COLORS = [
  '#6366f1', '#8b5cf6', '#ec4899', '#ef4444', '#f97316',
  '#f59e0b', '#10b981', '#14b8a6', '#0ea5e9', '#6b7280',
];

// ===== Focus =====
export const FOCUS_PRESETS = [
  { minutes: 25, label: '25 min' },
  { minutes: 45, label: '45 min' },
  { minutes: 60, label: '60 min' },
];

// ===== Days =====
export const DAYS_OF_WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const DAYS_SHORT = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

// ===== Planner hours =====
export const PLANNER_START_HOUR = 6;
export const PLANNER_END_HOUR = 22;
