import { create } from 'zustand';
import type { TimeBlock } from '../types';
import { parseISO, format, startOfWeek, addDays } from 'date-fns';
import { generateUUID, isValidUUID } from '../lib/utils';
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
    const user = await getAuthUser();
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

      if (error) {
        console.error('CRITICAL: Error fetching planner blocks from Supabase:', error.message);
      } else if (data) {
        set({ timeBlocks: data.map(dbToBlock) });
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
    set({ timeBlocks: [] });

    if (user) {
      const { error } = await supabase.from('planner_blocks').delete().eq('user_id', user.id);
      if (error) console.error('Error deleting planner blocks:', error.message);
    }
  },
}));
