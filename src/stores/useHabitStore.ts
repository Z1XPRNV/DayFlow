import { create } from 'zustand';
import type { Habit, HabitCompletion, HabitWithStats } from '../types';
import { calculateStreak, calculateCompletionPercentage, getWeeklyCompletions, generateUUID, isValidUUID } from '../lib/utils';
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

async function getAuthUser() {
  const user = useAuthStore.getState().user;
  if (user) return user;
  try {
    const { data } = await supabase.auth.getUser();
    if (data?.user) {
      useAuthStore.setState({ user: data.user });
      return data.user;
    }
  } catch (err) {
    console.error('getAuthUser exception:', err);
  }
  return null;
}

function dbToHabit(row: any): Habit {
  return {
    id: row.id,
    name: row.name,
    description: row.description || '',
    icon: row.icon || 'Target',
    color: row.color || '#6366f1',
    frequency: row.frequency || 'daily',
    targetDays: row.target_days || [0, 1, 2, 3, 4, 5, 6],
    startDate: row.start_date || (row.created_at ? row.created_at.split('T')[0] : new Date().toISOString().split('T')[0]),
    endDate: row.end_date || null,
    durationPreset: row.duration_preset || (row.end_date ? 'custom' : 'none'),
    preferredTime: row.preferred_time || null,
    durationMinutes: row.duration_minutes || 45,
    addToPlanner: row.add_to_planner ?? (!!row.preferred_time),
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
    const user = await getAuthUser();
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

      if (habitsRes.error) {
        console.error('CRITICAL: Error fetching habits from Supabase:', habitsRes.error.message);
      } else if (habitsRes.data) {
        set({ habits: habitsRes.data.map(dbToHabit) });
      }

      if (completionsRes.error) {
        console.error('CRITICAL: Error fetching habit completions from Supabase:', completionsRes.error.message);
      } else if (completionsRes.data) {
        set({ completions: completionsRes.data.map(dbToCompletion) });
      }
    } catch (err) {
      console.error('Fetch habits exception:', err);
    } finally {
      set({ isLoading: false });
    }
  },

  addHabit: async (habit) => {
    const user = await getAuthUser();
    const habitId = isValidUUID(habit.id) ? habit.id : generateUUID();
    const newHabit: Habit = {
      ...habit,
      id: habitId,
      startDate: habit.startDate || new Date().toISOString().split('T')[0],
      durationMinutes: habit.durationMinutes || 45,
      addToPlanner: habit.addToPlanner ?? (!!habit.preferredTime),
      createdAt: habit.createdAt || new Date().toISOString(),
    };

    set((state) => ({
      habits: [...state.habits, newHabit],
    }));

    if (user) {
      try {
        const payload: any = {
          id: newHabit.id,
          user_id: user.id,
          name: newHabit.name,
          icon: newHabit.icon,
          color: newHabit.color,
          frequency: newHabit.frequency,
          target_days: newHabit.targetDays,
          created_at: newHabit.createdAt,
        };
        if (newHabit.description !== undefined) payload.description = newHabit.description;
        if (newHabit.startDate !== undefined) payload.start_date = newHabit.startDate;
        if (newHabit.endDate !== undefined) payload.end_date = newHabit.endDate;
        if (newHabit.durationPreset !== undefined) payload.duration_preset = newHabit.durationPreset;
        if (newHabit.preferredTime !== undefined) payload.preferred_time = newHabit.preferredTime;
        if (newHabit.durationMinutes !== undefined) payload.duration_minutes = newHabit.durationMinutes;
        if (newHabit.addToPlanner !== undefined) payload.add_to_planner = newHabit.addToPlanner;

        const { error } = await supabase.from('habits').insert(payload);

        if (error) {
          console.error('CRITICAL: Supabase habits.insert failed:', error.message, error.details, error.hint);
          // Retry with core fields only if extended columns don't exist yet in remote schema
          if (error.message.includes('column') || error.code === '42703') {
            const fallbackPayload = {
              id: newHabit.id,
              user_id: user.id,
              name: newHabit.name,
              icon: newHabit.icon,
              color: newHabit.color,
              frequency: newHabit.frequency,
              target_days: newHabit.targetDays,
              created_at: newHabit.createdAt,
            };
            const { error: fbErr } = await supabase.from('habits').insert(fallbackPayload);
            if (fbErr) {
              set((state) => ({ habits: state.habits.filter((h) => h.id !== newHabit.id) }));
              throw new Error(`Failed to save habit to database: ${fbErr.message}`);
            }
          } else {
            set((state) => ({ habits: state.habits.filter((h) => h.id !== newHabit.id) }));
            throw new Error(`Failed to save habit to database: ${error.message}`);
          }
        }
      } catch (err) {
        console.error('Error adding habit to Supabase:', err);
        throw err;
      }
    }
  },

  updateHabit: async (id, updates) => {
    const user = await getAuthUser();
    const previousHabits = get().habits;

    set((state) => ({
      habits: state.habits.map((h) => (h.id === id ? { ...h, ...updates } : h)),
    }));

    if (user) {
      try {
        const dbUpdates: any = {};
        if (updates.name !== undefined) dbUpdates.name = updates.name;
        if (updates.description !== undefined) dbUpdates.description = updates.description;
        if (updates.icon !== undefined) dbUpdates.icon = updates.icon;
        if (updates.color !== undefined) dbUpdates.color = updates.color;
        if (updates.frequency !== undefined) dbUpdates.frequency = updates.frequency;
        if (updates.targetDays !== undefined) dbUpdates.target_days = updates.targetDays;
        if (updates.startDate !== undefined) dbUpdates.start_date = updates.startDate;
        if (updates.endDate !== undefined) dbUpdates.end_date = updates.endDate;
        if (updates.durationPreset !== undefined) dbUpdates.duration_preset = updates.durationPreset;
        if (updates.preferredTime !== undefined) dbUpdates.preferred_time = updates.preferredTime;
        if (updates.durationMinutes !== undefined) dbUpdates.duration_minutes = updates.durationMinutes;
        if (updates.addToPlanner !== undefined) dbUpdates.add_to_planner = updates.addToPlanner;

        const { error } = await supabase.from('habits').update(dbUpdates).eq('id', id);
        if (error) {
          console.error('CRITICAL: Supabase habits.update failed:', error.message);
          if (error.message.includes('column') || error.code === '42703') {
            const fallbackUpdates: any = {};
            if (updates.name !== undefined) fallbackUpdates.name = updates.name;
            if (updates.icon !== undefined) fallbackUpdates.icon = updates.icon;
            if (updates.color !== undefined) fallbackUpdates.color = updates.color;
            if (updates.frequency !== undefined) fallbackUpdates.frequency = updates.frequency;
            if (updates.targetDays !== undefined) fallbackUpdates.target_days = updates.targetDays;
            await supabase.from('habits').update(fallbackUpdates).eq('id', id);
          } else {
            set({ habits: previousHabits });
          }
        }
      } catch (err) {
        console.error('Error updating habit in Supabase:', err);
      }
    }
  },

  deleteHabit: async (id) => {
    const user = await getAuthUser();
    const previousHabits = get().habits;
    const previousCompletions = get().completions;

    set((state) => ({
      habits: state.habits.filter((h) => h.id !== id),
      completions: state.completions.filter((c) => c.habitId !== id),
    }));

    if (user) {
      try {
        const { error } = await supabase.from('habits').delete().eq('id', id);
        if (error) {
          console.error('CRITICAL: Supabase habits.delete failed:', error.message);
          set({ habits: previousHabits, completions: previousCompletions });
        }
      } catch (err) {
        console.error('Error deleting habit from Supabase:', err);
      }
    }
  },

  toggleCompletion: async (habitId, date) => {
    const user = await getAuthUser();
    const previousCompletions = get().completions;
    const existing = previousCompletions.find(
      (c) => c.habitId === habitId && c.date === date
    );

    if (existing) {
      // Optimistic delete
      set((state) => ({
        completions: state.completions.filter((c) => c.id !== existing.id),
      }));

      if (user) {
        try {
          const { error } = await supabase
            .from('habit_completions')
            .delete()
            .eq('habit_id', habitId)
            .eq('date', date)
            .eq('user_id', user.id);

          if (error) {
            console.error('CRITICAL: Supabase habit_completions.delete failed:', error.message);
            set({ completions: previousCompletions });
          }
        } catch (err) {
          console.error('Error deleting habit completion from Supabase:', err);
        }
      }
    } else {
      const completionId = generateUUID();
      const newCompletion: HabitCompletion = {
        id: completionId,
        habitId,
        date,
        completedAt: new Date().toISOString(),
      };

      // Optimistic insert
      set((state) => ({
        completions: [...state.completions, newCompletion],
      }));

      if (user) {
        try {
          const { error } = await supabase.from('habit_completions').insert({
            id: newCompletion.id,
            user_id: user.id,
            habit_id: habitId,
            date,
            completed_at: newCompletion.completedAt,
          });

          if (error) {
            console.error('CRITICAL: Supabase habit_completions.insert failed:', error.message, error.details);
            set({ completions: previousCompletions });
          }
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
    const user = await getAuthUser();
    const demo = seedHabits();

    set({ habits: demo.habits, completions: demo.completions });

    if (user) {
      const habitRows = demo.habits.map((h) => ({
        id: h.id,
        user_id: user.id,
        name: h.name,
        icon: h.icon,
        color: h.color,
        frequency: h.frequency,
        target_days: h.targetDays,
        created_at: h.createdAt,
      }));

      const compRows = demo.completions.map((c) => ({
        id: c.id,
        user_id: user.id,
        habit_id: c.habitId,
        date: c.date,
        completed_at: c.completedAt,
      }));

      const { error: hErr } = await supabase.from('habits').insert(habitRows);
      if (hErr) console.error('Error seeding habits:', hErr.message);

      const { error: cErr } = await supabase.from('habit_completions').insert(compRows);
      if (cErr) console.error('Error seeding habit completions:', cErr.message);
    }
  },

  resetToDemo: async () => {
    await get().resetAllData();
    await get().seedDemoData();
  },

  resetAllData: async () => {
    const user = await getAuthUser();
    set({ habits: [], completions: [] });

    if (user) {
      await supabase.from('habits').delete().eq('user_id', user.id);
      await supabase.from('habit_completions').delete().eq('user_id', user.id);
    }
  },
}));
