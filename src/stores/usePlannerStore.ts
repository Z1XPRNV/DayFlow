import { create } from 'zustand';
import { nanoid } from 'nanoid';
import type { TimeBlock } from '../types';
import { parseISO, format, startOfWeek, addDays } from 'date-fns';
import { seedTimeBlocks } from '../data/seed';
import { supabase } from '../lib/supabase';
import { useAuthStore } from './useAuthStore';

interface PlannerState {
  timeBlocks: TimeBlock[];
  isLoading: boolean;
  fetchTimeBlocks: () => Promise<void>;
  addTimeBlock: (block: TimeBlock) => Promise<void>;
  updateTimeBlock: (id: string, updates: Partial<TimeBlock>) => Promise<void>;
  deleteTimeBlock: (id: string) => Promise<void>;
  getBlocksForDate: (date: string | Date) => TimeBlock[];
  getBlocksForWeek: (startDate: string | Date) => TimeBlock[];
  seedDemoData: () => Promise<void>;
  resetToDemo: () => Promise<void>;
  resetAllData: () => Promise<void>;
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
  isLoading: false,

  fetchTimeBlocks: async () => {
    const user = useAuthStore.getState().user;
    if (!user) {
      set({ timeBlocks: [] });
      return;
    }

    set({ isLoading: true });
    try {
      const { data, error } = await supabase
        .from('planner_blocks')
        .select('*')
        .eq('user_id', user.id)
        .order('start_time', { ascending: true });

      if (data) {
        set({ timeBlocks: data.map(dbToBlock) });
      }
      if (error) {
        console.error('Error fetching planner blocks from Supabase:', error);
      }
    } catch (err) {
      console.error('Fetch planner blocks exception:', err);
    } finally {
      set({ isLoading: false });
    }
  },

  addTimeBlock: async (block) => {
    const user = useAuthStore.getState().user;
    const newBlock: TimeBlock = {
      ...block,
      id: block.id || nanoid(10),
      createdAt: block.createdAt || new Date().toISOString(),
    };

    set((state) => ({
      timeBlocks: [...state.timeBlocks, newBlock],
    }));

    if (user) {
      try {
        await supabase.from('planner_blocks').insert({
          id: newBlock.id,
          user_id: user.id,
          title: newBlock.title,
          category: newBlock.category,
          date: newBlock.date,
          start_time: newBlock.startTime,
          end_time: newBlock.endTime,
          created_at: newBlock.createdAt,
        });
      } catch (err) {
        console.error('Error adding planner block to Supabase:', err);
      }
    }
  },

  updateTimeBlock: async (id, updates) => {
    const user = useAuthStore.getState().user;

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

        await supabase.from('planner_blocks').update(dbUpdates).eq('id', id);
      } catch (err) {
        console.error('Error updating planner block in Supabase:', err);
      }
    }
  },

  deleteTimeBlock: async (id) => {
    const user = useAuthStore.getState().user;

    set((state) => ({
      timeBlocks: state.timeBlocks.filter((t) => t.id !== id),
    }));

    if (user) {
      try {
        await supabase.from('planner_blocks').delete().eq('id', id);
      } catch (err) {
        console.error('Error deleting planner block from Supabase:', err);
      }
    }
  },

  getBlocksForDate: (date) => {
    const d = typeof date === 'string' ? parseISO(date) : date;
    const dateStr = format(d, 'yyyy-MM-dd');
    return get().timeBlocks.filter((b) => b.date === dateStr);
  },

  getBlocksForWeek: (startDate) => {
    const d = typeof startDate === 'string' ? parseISO(startDate) : startDate;
    const weekStart = startOfWeek(d);
    const datesInWeek = Array.from({ length: 7 }, (_, i) => format(addDays(weekStart, i), 'yyyy-MM-dd'));
    
    return get().timeBlocks.filter((b) => datesInWeek.includes(b.date));
  },

  seedDemoData: async () => {
    const user = useAuthStore.getState().user;
    const demo = seedTimeBlocks();

    set({ timeBlocks: demo });

    if (user) {
      const rows = demo.map(b => ({
        id: b.id,
        user_id: user.id,
        title: b.title,
        category: b.category,
        date: b.date,
        start_time: b.startTime,
        end_time: b.endTime,
        created_at: b.createdAt,
      }));
      await supabase.from('planner_blocks').insert(rows);
    }
  },

  resetToDemo: async () => {
    await get().resetAllData();
    await get().seedDemoData();
  },

  resetAllData: async () => {
    const user = useAuthStore.getState().user;
    set({ timeBlocks: [] });

    if (user) {
      await supabase.from('planner_blocks').delete().eq('user_id', user.id);
    }
  },
}));
