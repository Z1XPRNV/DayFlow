import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Habit, HabitCompletion, HabitWithStats } from '../types';
import { calculateStreak, calculateCompletionPercentage, getWeeklyCompletions } from '../lib/utils';
import { seedHabits } from '../data/seed';

interface HabitState {
  habits: Habit[];
  completions: HabitCompletion[];
  addHabit: (habit: Habit) => void;
  updateHabit: (id: string, updates: Partial<Habit>) => void;
  deleteHabit: (id: string) => void;
  toggleCompletion: (habitId: string, date: string) => void;
  getHabitsWithStats: () => HabitWithStats[];
  seedDemoData: () => void;
  resetToDemo: () => void;
}

export const useHabitStore = create<HabitState>()(
  persist(
    (set, get) => ({
      habits: [],
      completions: [],
      addHabit: (habit) =>
        set((state) => ({
          habits: [...state.habits, habit],
        })),
      updateHabit: (id, updates) =>
        set((state) => ({
          habits: state.habits.map((h) =>
            h.id === id ? { ...h, ...updates } : h
          ),
        })),
      deleteHabit: (id) =>
        set((state) => ({
          habits: state.habits.filter((h) => h.id !== id),
          completions: state.completions.filter((c) => c.habitId !== id),
        })),
      toggleCompletion: (habitId, date) =>
        set((state) => {
          const existing = state.completions.find(
            (c) => c.habitId === habitId && c.date === date
          );
          if (existing) {
            return {
              completions: state.completions.filter((c) => c.id !== existing.id),
            };
          } else {
            return {
              completions: [
                ...state.completions,
                {
                  id: Math.random().toString(36).substr(2, 9),
                  habitId,
                  date,
                  completedAt: new Date().toISOString(),
                },
              ],
            };
          }
        }),
      getHabitsWithStats: () => {
        const { habits, completions } = get();
        const todayStr = new Date().toISOString().split('T')[0];
        
        return habits.map((habit) => {
          const { current, best } = calculateStreak(habit.id, completions, habit.targetDays);
          const percentage = calculateCompletionPercentage(habit.id, completions, habit.targetDays);
          const weekly = getWeeklyCompletions(habit.id, completions);
          const completedToday = completions.some(
            (c) => c.habitId === habit.id && c.date === todayStr
          );

          return {
            ...habit,
            currentStreak: current,
            bestStreak: best,
            completionPercentage: percentage,
            completedToday,
            weeklyCompletions: weekly,
          };
        });
      },
      seedDemoData: () => {
        const demoData = seedHabits();
        set({ habits: demoData.habits, completions: demoData.completions });
      },
      resetToDemo: () => {
        const demoData = seedHabits();
        set({ habits: demoData.habits, completions: demoData.completions });
      },
    }),
    {
      name: 'dayflow-habits',
    }
  )
);
