import { create } from 'zustand';
import { nanoid } from 'nanoid';
import type { Habit, HabitCompletion, HabitWithStats } from '../types';
import { calculateStreak, calculateCompletionPercentage, getWeeklyCompletions } from '../lib/utils';
import { seedHabits } from '../data/seed';
import { supabase } from '../lib/supabase';
import { useAuthStore } from './useAuthStore';

interface HabitState {
  habits: Habit[];
  completions: HabitCompletion[];
  isLoading: boolean;
  fetchHabits: () => Promise<void>;
  addHabit: (habit: Habit) => Promise<void>;
  updateHabit: (id: string, updates: Partial<Habit>) => Promise<void>;
  deleteHabit: (id: string) => Promise<void>;
  toggleCompletion: (habitId: string, date: string) => Promise<void>;
  getHabitsWithStats: () => HabitWithStats[];
  seedDemoData: () => Promise<void>;
  resetToDemo: () => Promise<void>;
  resetAllData: () => Promise<void>;
}

function dbToHabit(row: any): Habit {
  return {
    id: row.id,
    name: row.name,
    icon: row.icon,
    color: row.color,
    frequency: row.frequency,
    targetDays: row.target_days || [0, 1, 2, 3, 4, 5, 6],
    createdAt: row.created_at,
  };
}

function dbToCompletion(row: any): HabitCompletion {
  return {
    id: row.id,
    habitId: row.habit_id,
    date: row.date,
    completedAt: row.completed_at,
  };
}

export const useHabitStore = create<HabitState>((set, get) => ({
  habits: [],
  completions: [],
  isLoading: false,

  fetchHabits: async () => {
    const user = useAuthStore.getState().user;
    if (!user) {
      set({ habits: [], completions: [] });
      return;
    }

    set({ isLoading: true });
    try {
      const [habitsRes, completionsRes] = await Promise.all([
        supabase.from('habits').select('*').eq('user_id', user.id).order('created_at', { ascending: true }),
        supabase.from('habit_completions').select('*').eq('user_id', user.id),
      ]);

      if (habitsRes.data) {
        set({ habits: habitsRes.data.map(dbToHabit) });
      }
      if (completionsRes.data) {
        set({ completions: completionsRes.data.map(dbToCompletion) });
      }
    } catch (err) {
      console.error('Error fetching habits from Supabase:', err);
    } finally {
      set({ isLoading: false });
    }
  },

  addHabit: async (habit) => {
    const user = useAuthStore.getState().user;
    const newHabit: Habit = {
      ...habit,
      id: habit.id || nanoid(10),
      createdAt: habit.createdAt || new Date().toISOString(),
    };

    set((state) => ({
      habits: [...state.habits, newHabit],
    }));

    if (user) {
      try {
        await supabase.from('habits').insert({
          id: newHabit.id,
          user_id: user.id,
          name: newHabit.name,
          icon: newHabit.icon,
          color: newHabit.color,
          frequency: newHabit.frequency,
          target_days: newHabit.targetDays,
          created_at: newHabit.createdAt,
        });
      } catch (err) {
        console.error('Error adding habit to Supabase:', err);
      }
    }
  },

  updateHabit: async (id, updates) => {
    const user = useAuthStore.getState().user;

    set((state) => ({
      habits: state.habits.map((h) => (h.id === id ? { ...h, ...updates } : h)),
    }));

    if (user) {
      try {
        const dbUpdates: any = {};
        if (updates.name !== undefined) dbUpdates.name = updates.name;
        if (updates.icon !== undefined) dbUpdates.icon = updates.icon;
        if (updates.color !== undefined) dbUpdates.color = updates.color;
        if (updates.frequency !== undefined) dbUpdates.frequency = updates.frequency;
        if (updates.targetDays !== undefined) dbUpdates.target_days = updates.targetDays;

        await supabase.from('habits').update(dbUpdates).eq('id', id);
      } catch (err) {
        console.error('Error updating habit in Supabase:', err);
      }
    }
  },

  deleteHabit: async (id) => {
    const user = useAuthStore.getState().user;

    set((state) => ({
      habits: state.habits.filter((h) => h.id !== id),
      completions: state.completions.filter((c) => c.habitId !== id),
    }));

    if (user) {
      try {
        await supabase.from('habits').delete().eq('id', id);
      } catch (err) {
        console.error('Error deleting habit from Supabase:', err);
      }
    }
  },

  toggleCompletion: async (habitId, date) => {
    const user = useAuthStore.getState().user;
    const existing = get().completions.find(
      (c) => c.habitId === habitId && c.date === date
    );

    if (existing) {
      set((state) => ({
        completions: state.completions.filter((c) => c.id !== existing.id),
      }));

      if (user) {
        try {
          await supabase
            .from('habit_completions')
            .delete()
            .eq('habit_id', habitId)
            .eq('date', date)
            .eq('user_id', user.id);
        } catch (err) {
          console.error('Error deleting habit completion from Supabase:', err);
        }
      }
    } else {
      const newCompletion: HabitCompletion = {
        id: nanoid(10),
        habitId,
        date,
        completedAt: new Date().toISOString(),
      };

      set((state) => ({
        completions: [...state.completions, newCompletion],
      }));

      if (user) {
        try {
          await supabase.from('habit_completions').insert({
            id: newCompletion.id,
            user_id: user.id,
            habit_id: habitId,
            date,
            completed_at: newCompletion.completedAt,
          });
        } catch (err) {
          console.error('Error adding habit completion to Supabase:', err);
        }
      }
    }
  },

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

  seedDemoData: async () => {
    const user = useAuthStore.getState().user;
    const demo = seedHabits();

    set({ habits: demo.habits, completions: demo.completions });

    if (user) {
      const habitRows = demo.habits.map(h => ({
        id: h.id,
        user_id: user.id,
        name: h.name,
        icon: h.icon,
        color: h.color,
        frequency: h.frequency,
        target_days: h.targetDays,
        created_at: h.createdAt,
      }));

      const compRows = demo.completions.map(c => ({
        id: c.id,
        user_id: user.id,
        habit_id: c.habitId,
        date: c.date,
        completed_at: c.completedAt,
      }));

      await supabase.from('habits').insert(habitRows);
      await supabase.from('habit_completions').insert(compRows);
    }
  },

  resetToDemo: async () => {
    await get().resetAllData();
    await get().seedDemoData();
  },

  resetAllData: async () => {
    const user = useAuthStore.getState().user;
    set({ habits: [], completions: [] });

    if (user) {
      await supabase.from('habits').delete().eq('user_id', user.id);
      await supabase.from('habit_completions').delete().eq('user_id', user.id);
    }
  },
}));
