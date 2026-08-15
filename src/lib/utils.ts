import { format, isToday, isYesterday, differenceInDays, startOfDay, subDays, isSameDay, parseISO } from 'date-fns';
import type { HabitCompletion, Task } from '../types';

// ===== Class Name Merge =====
type ClassValue = string | number | boolean | undefined | null | Record<string, boolean | undefined | null> | ClassValue[];

export function cn(...inputs: ClassValue[]): string {
  const classes: string[] = [];
  
  for (const input of inputs) {
    if (!input) continue;
    
    if (typeof input === 'string') {
      classes.push(input);
    } else if (typeof input === 'number') {
      classes.push(String(input));
    } else if (Array.isArray(input)) {
      const result = cn(...input);
      if (result) classes.push(result);
    } else if (typeof input === 'object') {
      for (const [key, value] of Object.entries(input)) {
        if (value) classes.push(key);
      }
    }
  }
  
  return classes.join(' ');
}

// ===== Date Formatting =====
export function formatDate(date: string | Date): string {
  const d = typeof date === 'string' ? parseISO(date) : date;
  if (isToday(d)) return 'Today';
  if (isYesterday(d)) return 'Yesterday';
  return format(d, 'MMM d, yyyy');
}

export function formatTime(time: string): string {
  const [h, m] = time.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 || 12;
  return `${hour}:${m.toString().padStart(2, '0')} ${ampm}`;
}

export function getToday(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

export function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  if (hour < 21) return 'Good evening';
  return 'Good night';
}

// ===== Streak Calculator =====
export function calculateStreak(
  habitId: string,
  completions: HabitCompletion[],
  targetDays: number[]
): { current: number; best: number } {
  const habitCompletions = completions
    .filter(c => c.habitId === habitId)
    .map(c => c.date)
    .sort()
    .reverse();

  if (habitCompletions.length === 0) return { current: 0, best: 0 };

  const completionSet = new Set(habitCompletions);
  let current = 0;
  let best = 0;
  let tempStreak = 0;
  let checkDate = startOfDay(new Date());

  // Calculate current streak
  for (let i = 0; i < 365; i++) {
    const dateStr = format(checkDate, 'yyyy-MM-dd');
    const dayOfWeek = checkDate.getDay();

    if (targetDays.length > 0 && !targetDays.includes(dayOfWeek)) {
      checkDate = subDays(checkDate, 1);
      continue;
    }

    if (completionSet.has(dateStr)) {
      current++;
      checkDate = subDays(checkDate, 1);
    } else {
      // Allow today to be incomplete
      if (i === 0) {
        checkDate = subDays(checkDate, 1);
        continue;
      }
      break;
    }
  }

  // Calculate best streak
  const sortedDates = [...completionSet].sort();
  tempStreak = 0;
  for (let i = 0; i < sortedDates.length; i++) {
    if (i === 0) {
      tempStreak = 1;
    } else {
      const prev = parseISO(sortedDates[i - 1]);
      const curr = parseISO(sortedDates[i]);
      const diff = differenceInDays(curr, prev);
      if (diff === 1) {
        tempStreak++;
      } else {
        tempStreak = 1;
      }
    }
    best = Math.max(best, tempStreak);
  }

  best = Math.max(best, current);
  return { current, best };
}

// ===== Completion Percentage =====
export function calculateCompletionPercentage(
  habitId: string,
  completions: HabitCompletion[],
  targetDays: number[],
  days: number = 30
): number {
  const habitCompletions = completions.filter(c => c.habitId === habitId);
  const completionSet = new Set(habitCompletions.map(c => c.date));
  let targetCount = 0;
  let completedCount = 0;

  for (let i = 0; i < days; i++) {
    const date = subDays(new Date(), i);
    const dayOfWeek = date.getDay();
    if (targetDays.length > 0 && !targetDays.includes(dayOfWeek)) continue;
    targetCount++;
    if (completionSet.has(format(date, 'yyyy-MM-dd'))) {
      completedCount++;
    }
  }

  return targetCount === 0 ? 0 : Math.round((completedCount / targetCount) * 100);
}

// ===== Weekly Completions =====
export function getWeeklyCompletions(
  habitId: string,
  completions: HabitCompletion[]
): boolean[] {
  const result: boolean[] = [];
  const completionSet = new Set(
    completions.filter(c => c.habitId === habitId).map(c => c.date)
  );

  for (let i = 6; i >= 0; i--) {
    const date = format(subDays(new Date(), i), 'yyyy-MM-dd');
    result.push(completionSet.has(date));
  }
  return result;
}

// ===== Today Score =====
export function calculateTodayScore(
  tasks: Task[],
  habitCompletionsToday: number,
  totalHabitsToday: number,
  focusMinutesToday: number,
  scheduledBlocksCompleted: number,
  totalScheduledBlocks: number
): number {
  const todayTasks = tasks.filter(t => t.status === 'today' || t.status === 'in-progress' || (t.status === 'done' && t.completedAt && isToday(parseISO(t.completedAt))));
  const completedTodayTasks = todayTasks.filter(t => t.status === 'done');

  const taskScore = todayTasks.length > 0
    ? (completedTodayTasks.length / todayTasks.length) * 30
    : 15;

  const habitScore = totalHabitsToday > 0
    ? (habitCompletionsToday / totalHabitsToday) * 30
    : 15;

  const focusScore = Math.min(focusMinutesToday / 120, 1) * 25;

  const scheduleScore = totalScheduledBlocks > 0
    ? (scheduledBlocksCompleted / totalScheduledBlocks) * 15
    : 7.5;

  return Math.round(taskScore + habitScore + focusScore + scheduleScore);
}

// ===== Date Helpers =====
export function isSameDateStr(date1: string, date2: string): boolean {
  return isSameDay(parseISO(date1), parseISO(date2));
}

export function getDaysRemaining(targetDate: string): number {
  return differenceInDays(parseISO(targetDate), new Date());
}

export function getGoalProgress(milestones: { completed: boolean }[]): number {
  if (milestones.length === 0) return 0;
  const completed = milestones.filter(m => m.completed).length;
  return Math.round((completed / milestones.length) * 100);
}
