import { format, isToday, isYesterday, differenceInDays, startOfDay, subDays, isSameDay, parseISO } from 'date-fns';
import type { HabitCompletion, Task } from '../types';

// ===== UUID v4 Generator =====
export function generateUUID(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function isValidUUID(str: string | null | undefined): boolean {
  if (!str || typeof str !== 'string') return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(str);
}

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
    .map(c => c.date);

  if (habitCompletions.length === 0) return { current: 0, best: 0 };

  const completionSet = new Set(habitCompletions);
  const activeTargetDays = targetDays.length > 0 ? targetDays : [0, 1, 2, 3, 4, 5, 6];

  let current = 0;
  let best = 0;

  // 1. Calculate Current Streak
  const today = startOfDay(new Date());
  const todayStr = format(today, 'yyyy-MM-dd');
  const todayDayOfWeek = today.getDay();
  const isTodayTarget = activeTargetDays.includes(todayDayOfWeek);
  const isTodayCompleted = completionSet.has(todayStr);

  if (isTodayTarget && isTodayCompleted) {
    current = 1;
    // Count consecutive target days backwards from yesterday
    let checkDate = subDays(today, 1);
    for (let i = 0; i < 365; i++) {
      const dayOfWeek = checkDate.getDay();
      if (activeTargetDays.includes(dayOfWeek)) {
        const dateStr = format(checkDate, 'yyyy-MM-dd');
        if (completionSet.has(dateStr)) {
          current++;
        } else {
          break;
        }
      }
      checkDate = subDays(checkDate, 1);
    }
  } else {
    // If today is incomplete or not a target day, check from most recent target day before today
    let checkDate = subDays(today, 1);
    let foundFirstTarget = false;
    for (let i = 0; i < 365; i++) {
      const dayOfWeek = checkDate.getDay();
      if (activeTargetDays.includes(dayOfWeek)) {
        const dateStr = format(checkDate, 'yyyy-MM-dd');
        if (completionSet.has(dateStr)) {
          current++;
          foundFirstTarget = true;
        } else {
          // If the most recent target day was missed, streak is 0
          break;
        }
      }
      checkDate = subDays(checkDate, 1);
    }
    if (!foundFirstTarget) {
      current = 0;
    }
  }

  // 2. Calculate Best Streak across all history
  const sortedDates = [...completionSet].sort();
  if (sortedDates.length > 0) {
    const minDate = parseISO(sortedDates[0]);
    const maxDate = parseISO(sortedDates[sortedDates.length - 1]);
    
    let runningStreak = 0;
    let curr = minDate;
    
    while (curr <= maxDate) {
      const dayOfWeek = curr.getDay();
      if (activeTargetDays.includes(dayOfWeek)) {
        const dateStr = format(curr, 'yyyy-MM-dd');
        if (completionSet.has(dateStr)) {
          runningStreak++;
          best = Math.max(best, runningStreak);
        } else {
          runningStreak = 0;
        }
      }
      curr = subDays(curr, -1); // add 1 day
    }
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

// ===== Time Calculation Helpers =====
export function timeToMinutes(timeStr: string): number {
  if (!timeStr) return 0;
  const [h, m] = timeStr.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function minutesToTime(totalMins: number): string {
  const normalized = Math.max(0, totalMins) % (24 * 60);
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}

export function addMinutesToTime(timeStr: string, minutes: number): string {
  const total = timeToMinutes(timeStr) + minutes;
  return minutesToTime(total);
}
