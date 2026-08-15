import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { FocusSession } from '../types';
import { parseISO, isSameDay, isWithinInterval, startOfDay, endOfDay } from 'date-fns';
import { seedFocusSessions } from '../data/seed';

interface FocusState {
  sessions: FocusSession[];
  addSession: (session: FocusSession) => void;
  getSessionsForDate: (date: string | Date) => FocusSession[];
  getTotalFocusMinutes: (days: number) => number;
  getSessionsInRange: (startDate: Date, endDate: Date) => FocusSession[];
  seedDemoData: () => void;
  resetToDemo: () => void;
}

export const useFocusStore = create<FocusState>()(
  persist(
    (set, get) => ({
      sessions: [],
      addSession: (session) =>
        set((state) => ({
          sessions: [...state.sessions, session],
        })),
      getSessionsForDate: (date) => {
        const target = typeof date === 'string' ? parseISO(date) : date;
        return get().sessions.filter((s) => isSameDay(parseISO(s.completedAt), target));
      },
      getTotalFocusMinutes: (days) => {
        const now = new Date();
        const start = startOfDay(new Date(now.getTime() - days * 24 * 60 * 60 * 1000));
        
        return get()
          .sessions.filter((s) => new Date(s.completedAt) >= start)
          .reduce((total, s) => total + s.actualMinutes, 0);
      },
      getSessionsInRange: (startDate, endDate) => {
        return get().sessions.filter((s) => {
          const d = parseISO(s.completedAt);
          return isWithinInterval(d, { start: startOfDay(startDate), end: endOfDay(endDate) });
        });
      },
      seedDemoData: () => {
        set({ sessions: seedFocusSessions() });
      },
      resetToDemo: () => {
        set({ sessions: seedFocusSessions() });
      },
    }),
    {
      name: 'dayflow-focus',
    }
  )
);
