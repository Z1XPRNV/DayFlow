import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { TimeBlock } from '../types';
import { parseISO, format, startOfWeek, addDays } from 'date-fns';
import { seedTimeBlocks } from '../data/seed';

interface PlannerState {
  timeBlocks: TimeBlock[];
  addTimeBlock: (block: TimeBlock) => void;
  updateTimeBlock: (id: string, updates: Partial<TimeBlock>) => void;
  deleteTimeBlock: (id: string) => void;
  getBlocksForDate: (date: string | Date) => TimeBlock[];
  getBlocksForWeek: (startDate: string | Date) => TimeBlock[];
  seedDemoData: () => void;
  resetToDemo: () => void;
}

export const usePlannerStore = create<PlannerState>()(
  persist(
    (set, get) => ({
      timeBlocks: [],
      addTimeBlock: (block) =>
        set((state) => ({
          timeBlocks: [...state.timeBlocks, block],
        })),
      updateTimeBlock: (id, updates) =>
        set((state) => ({
          timeBlocks: state.timeBlocks.map((t) =>
            t.id === id ? { ...t, ...updates } : t
          ),
        })),
      deleteTimeBlock: (id) =>
        set((state) => ({
          timeBlocks: state.timeBlocks.filter((t) => t.id !== id),
        })),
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
      seedDemoData: () => {
        set({ timeBlocks: seedTimeBlocks() });
      },
      resetToDemo: () => {
        set({ timeBlocks: seedTimeBlocks() });
      },
    }),
    {
      name: 'dayflow-planner',
    }
  )
);
