import { create } from 'zustand';
import type { TimeBlock, Habit, HabitScheduleOverride } from '../types';
import { parseISO, format, startOfWeek, addDays } from 'date-fns';
import { generateUUID, isValidUUID, addMinutesToTime } from '../lib/utils';
import { seedTimeBlocks } from '../data/seed';
import { supabase } from '../lib/supabase';
import { useAuthStore } from './useAuthStore';

const HABIT_OVERRIDES_KEY = 'zeninflow_habit_overrides';

interface PlannerState {
  timeBlocks: TimeBlock[];
  habitOverrides: HabitScheduleOverride[];
  isLoading: boolean;
  fetchTimeBlocks: () => Promise<void>;
  addTimeBlock: (block: TimeBlock) => Promise<void>;
  updateTimeBlock: (id: string, updates: Partial<TimeBlock>) => Promise<void>;
  deleteTimeBlock: (id: string) => Promise<void>;
  setHabitOverride: (override: HabitScheduleOverride) => Promise<void>;
  deleteHabitOccurrence: (habitId: string, date: string) => Promise<void>;
  getBlocksForDate: (date: string | Date) => TimeBlock[];
  getBlocksForWeek: (startDate: string | Date) => TimeBlock[];
  getMergedBlocksForDate: (date: string | Date, habits: Habit[]) => TimeBlock[];
  getMergedBlocksForWeek: (startDate: string | Date, habits: Habit[]) => TimeBlock[];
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

function loadLocalOverrides(): HabitScheduleOverride[] {
  try {
    const raw = localStorage.getItem(HABIT_OVERRIDES_KEY) || localStorage.getItem('dayflow_habit_overrides');
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalOverrides(overrides: HabitScheduleOverride[]) {
  try {
    localStorage.setItem(HABIT_OVERRIDES_KEY, JSON.stringify(overrides));
  } catch (err) {
    console.error('Failed to save habit overrides to storage:', err);
  }
}

function dbToBlock(row: any): TimeBlock {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    date: row.date,
    startTime: row.start_time,
    endTime: row.end_time,
    createdAt: row.created_at,
  };
}

export const usePlannerStore = create<PlannerState>((set, get) => ({
  timeBlocks: [],
  habitOverrides: loadLocalOverrides(),
  isLoading: false,

  fetchTimeBlocks: async () => {
    const user = await getAuthUser();
    if (!user) {
      set({ timeBlocks: [], habitOverrides: loadLocalOverrides() });
      return;
    }

    set({ isLoading: true });
    try {
      const { data, error } = await supabase
        .from('planner_blocks')
        .select('*')
        .eq('user_id', user.id)
        .order('start_time', { ascending: true });

      if (error) {
        console.error('CRITICAL: Error fetching planner blocks from Supabase:', error.message);
      } else if (data) {
        set({ timeBlocks: data.map(dbToBlock), habitOverrides: loadLocalOverrides() });
      }
    } catch (err) {
      console.error('Fetch planner blocks exception:', err);
    } finally {
      set({ isLoading: false });
    }
  },

  addTimeBlock: async (block) => {
    const user = await getAuthUser();
    const blockId = isValidUUID(block.id) ? block.id : generateUUID();
    const newBlock: TimeBlock = {
      ...block,
      id: blockId,
      createdAt: block.createdAt || new Date().toISOString(),
    };

    set((state) => ({
      timeBlocks: [...state.timeBlocks, newBlock],
    }));

    if (user) {
      try {
        const { error } = await supabase.from('planner_blocks').insert({
          id: newBlock.id,
          user_id: user.id,
          title: newBlock.title,
          category: newBlock.category,
          date: newBlock.date,
          start_time: newBlock.startTime,
          end_time: newBlock.endTime,
          created_at: newBlock.createdAt,
        });

        if (error) {
          console.error('CRITICAL: Supabase planner_blocks.insert failed:', error.message, error.details);
          set((state) => ({ timeBlocks: state.timeBlocks.filter((t) => t.id !== newBlock.id) }));
          throw new Error(`Failed to save time block to database: ${error.message}`);
        }
      } catch (err) {
        console.error('Error adding planner block to Supabase:', err);
        throw err;
      }
    }
  },

  updateTimeBlock: async (id, updates) => {
    const user = await getAuthUser();
    const previousBlocks = get().timeBlocks;

    set((state) => ({
      timeBlocks: state.timeBlocks.map((t) =>
        t.id === id ? { ...t, ...updates } : t
      ),
    }));

    if (user) {
      try {
        const dbUpdates: any = {};
        if (updates.title !== undefined) dbUpdates.title = updates.title;
        if (updates.category !== undefined) dbUpdates.category = updates.category;
        if (updates.date !== undefined) dbUpdates.date = updates.date;
        if (updates.startTime !== undefined) dbUpdates.start_time = updates.startTime;
        if (updates.endTime !== undefined) dbUpdates.end_time = updates.endTime;

        const { error } = await supabase.from('planner_blocks').update(dbUpdates).eq('id', id);
        if (error) {
          console.error('CRITICAL: Supabase planner_blocks.update failed:', error.message);
          set({ timeBlocks: previousBlocks });
        }
      } catch (err) {
        console.error('Error updating planner block in Supabase:', err);
      }
    }
  },

  deleteTimeBlock: async (id) => {
    const user = await getAuthUser();
    const previousBlocks = get().timeBlocks;

    set((state) => ({
      timeBlocks: state.timeBlocks.filter((t) => t.id !== id),
    }));

    if (user) {
      try {
        const { error } = await supabase.from('planner_blocks').delete().eq('id', id);
        if (error) {
          console.error('CRITICAL: Supabase planner_blocks.delete failed:', error.message);
          set({ timeBlocks: previousBlocks });
        }
      } catch (err) {
        console.error('Error deleting planner block from Supabase:', err);
      }
    }
  },

  setHabitOverride: async (override: HabitScheduleOverride) => {
    const previousOverrides = get().habitOverrides;
    const exists = previousOverrides.some(
      (o) => o.habitId === override.habitId && (o.date === override.date || (override.originalDate && o.originalDate === override.originalDate))
    );

    let updatedOverrides: HabitScheduleOverride[];
    if (exists) {
      updatedOverrides = previousOverrides.map((o) => {
        if (o.habitId === override.habitId && (o.date === override.date || (override.originalDate && o.originalDate === override.originalDate))) {
          return { ...o, ...override };
        }
        return o;
      });
    } else {
      updatedOverrides = [...previousOverrides, override];
    }

    set({ habitOverrides: updatedOverrides });
    saveLocalOverrides(updatedOverrides);
  },

  deleteHabitOccurrence: async (habitId: string, date: string) => {
    const override: HabitScheduleOverride = {
      id: generateUUID(),
      habitId,
      date,
      startTime: '00:00',
      endTime: '00:00',
      isDeleted: true,
      createdAt: new Date().toISOString(),
    };
    await get().setHabitOverride(override);
  },

  getBlocksForDate: (date) => {
    const d = typeof date === 'string' ? parseISO(date) : date;
    const dateStr = format(d, 'yyyy-MM-dd');
    return get().timeBlocks.filter((b) => b.date === dateStr);
  },

  getBlocksForWeek: (startDate) => {
    const d = typeof startDate === 'string' ? parseISO(startDate) : startDate;
    const weekStart = startOfWeek(d, { weekStartsOn: 1 });
    const datesInWeek = Array.from({ length: 7 }, (_, i) => format(addDays(weekStart, i), 'yyyy-MM-dd'));
    
    return get().timeBlocks.filter((b) => datesInWeek.includes(b.date));
  },

  getMergedBlocksForDate: (date, habits) => {
    const d = typeof date === 'string' ? parseISO(date) : date;
    const dateStr = format(d, 'yyyy-MM-dd');
    const dayOfWeek = d.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat

    const manualBlocks = get().timeBlocks.filter((b) => b.date === dateStr);
    const { habitOverrides } = get();
    const habitBlocks: TimeBlock[] = [];

    habits.forEach((habit) => {
      // Must have "Add to Planner" enabled and a preferredTime set
      if (!habit.addToPlanner || !habit.preferredTime) return;

      const habitStart = habit.startDate || habit.createdAt.split('T')[0];
      if (dateStr < habitStart) return;
      if (habit.endDate && dateStr > habit.endDate) return;

      const targetDays = habit.targetDays && habit.targetDays.length > 0
        ? habit.targetDays
        : [0, 1, 2, 3, 4, 5, 6];

      // Check if this date was originally a target day
      const isNaturalTargetDay = targetDays.includes(dayOfWeek);

      // Check for overrides on this date (or originalDate moved away from this date)
      const overrideThisDate = habitOverrides.find(
        (o) => o.habitId === habit.id && o.date === dateStr
      );

      const overrideMovedAway = habitOverrides.find(
        (o) => o.habitId === habit.id && o.originalDate === dateStr && o.date !== dateStr
      );

      // If an occurrence was moved from this date to a different date, do not render on this date
      if (overrideMovedAway) return;

      // If not a natural target day and no override was explicitly moved to this date, skip
      if (!isNaturalTargetDay && !overrideThisDate) return;

      // If explicitly deleted for this date, skip
      if (overrideThisDate?.isDeleted) return;

      const startTime = overrideThisDate ? overrideThisDate.startTime : habit.preferredTime;
      const durationMins = habit.durationMinutes || 45;
      const endTime = overrideThisDate
        ? overrideThisDate.endTime
        : addMinutesToTime(startTime, durationMins);

      habitBlocks.push({
        id: `habit-${habit.id}-${dateStr}`,
        title: habit.name,
        category: 'personal',
        date: dateStr,
        startTime,
        endTime,
        isHabit: true,
        habitId: habit.id,
        habitColor: habit.color,
        habitIcon: habit.icon,
        isOverridden: !!overrideThisDate,
        createdAt: habit.createdAt,
      });
    });

    const combined = [...manualBlocks, ...habitBlocks];
    return combined.sort((a, b) => a.startTime.localeCompare(b.startTime));
  },

  getMergedBlocksForWeek: (startDate, habits) => {
    const d = typeof startDate === 'string' ? parseISO(startDate) : startDate;
    const weekStart = startOfWeek(d, { weekStartsOn: 1 });
    const datesInWeek = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

    const result: TimeBlock[] = [];
    datesInWeek.forEach((day) => {
      result.push(...get().getMergedBlocksForDate(day, habits));
    });
    return result;
  },

  seedDemoData: async () => {
    const user = await getAuthUser();
    const demo = seedTimeBlocks();

    set({ timeBlocks: demo });

    if (user) {
      const rows = demo.map((b) => ({
        id: b.id,
        user_id: user.id,
        title: b.title,
        category: b.category,
        date: b.date,
        start_time: b.startTime,
        end_time: b.endTime,
        created_at: b.createdAt,
      }));
      const { error } = await supabase.from('planner_blocks').insert(rows);
      if (error) console.error('Error seeding planner blocks:', error.message);
    }
  },

  resetToDemo: async () => {
    await get().resetAllData();
    await get().seedDemoData();
  },

  resetAllData: async () => {
    const user = await getAuthUser();
    set({ timeBlocks: [], habitOverrides: [] });
    saveLocalOverrides([]);

    if (user) {
      const { error } = await supabase.from('planner_blocks').delete().eq('user_id', user.id);
      if (error) console.error('Error deleting planner blocks:', error.message);
    }
  },
}));
