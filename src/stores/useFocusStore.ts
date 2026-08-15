import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { FocusSession, ActiveTimerState } from '../types';
import { parseISO, isSameDay, isWithinInterval, startOfDay, endOfDay } from 'date-fns';
import { seedFocusSessions } from '../data/seed';

interface FocusState {
  sessions: FocusSession[];
  activeTimer: ActiveTimerState;
  addSession: (session: FocusSession) => void;
  startTimer: (durationSeconds?: number, linkedTaskId?: string | null) => void;
  pauseTimer: () => void;
  resumeTimer: () => void;
  resetTimer: (newDuration?: number) => void;
  setDuration: (durationSeconds: number) => void;
  setLinkedTaskId: (taskId: string | null) => void;
  stopTimer: (recordSession?: boolean, taskTitle?: string) => void;
  completeTimer: (taskTitle?: string) => void;
  getRemainingSeconds: () => number;
  getSessionsForDate: (date: string | Date) => FocusSession[];
  getTotalFocusMinutes: (days: number) => number;
  getSessionsInRange: (startDate: Date, endDate: Date) => FocusSession[];
  seedDemoData: () => void;
  resetToDemo: () => void;
}

const defaultActiveTimer: ActiveTimerState = {
  status: 'idle',
  duration: 25 * 60,
  startTimestamp: null,
  elapsedBeforePause: 0,
  linkedTaskId: null,
};

export const useFocusStore = create<FocusState>()(
  persist(
    (set, get) => ({
      sessions: [],
      activeTimer: defaultActiveTimer,

      addSession: (session) =>
        set((state) => ({
          sessions: [session, ...state.sessions],
        })),

      startTimer: (durationSeconds, linkedTaskId) =>
        set((state) => ({
          activeTimer: {
            status: 'running',
            duration: durationSeconds ?? state.activeTimer.duration,
            startTimestamp: Date.now(),
            elapsedBeforePause: 0,
            linkedTaskId: linkedTaskId !== undefined ? linkedTaskId : state.activeTimer.linkedTaskId,
          },
        })),

      pauseTimer: () =>
        set((state) => {
          if (state.activeTimer.status !== 'running') return state;
          const currentRunElapsed = state.activeTimer.startTimestamp
            ? Math.floor((Date.now() - state.activeTimer.startTimestamp) / 1000)
            : 0;
          return {
            activeTimer: {
              ...state.activeTimer,
              status: 'paused',
              elapsedBeforePause: state.activeTimer.elapsedBeforePause + currentRunElapsed,
              startTimestamp: null,
            },
          };
        }),

      resumeTimer: () =>
        set((state) => {
          if (state.activeTimer.status === 'running') return state;
          return {
            activeTimer: {
              ...state.activeTimer,
              status: 'running',
              startTimestamp: Date.now(),
            },
          };
        }),

      resetTimer: (newDuration) =>
        set((state) => ({
          activeTimer: {
            ...state.activeTimer,
            status: 'idle',
            duration: newDuration ?? state.activeTimer.duration,
            startTimestamp: null,
            elapsedBeforePause: 0,
          },
        })),

      setDuration: (durationSeconds) =>
        set((state) => ({
          activeTimer: {
            ...state.activeTimer,
            duration: durationSeconds,
            elapsedBeforePause: 0,
            startTimestamp: state.activeTimer.status === 'running' ? Date.now() : null,
          },
        })),

      setLinkedTaskId: (taskId) =>
        set((state) => ({
          activeTimer: {
            ...state.activeTimer,
            linkedTaskId: taskId,
          },
        })),

      getRemainingSeconds: () => {
        const { activeTimer } = get();
        if (activeTimer.status === 'idle') return activeTimer.duration;
        if (activeTimer.status === 'completed') return 0;

        let elapsed = activeTimer.elapsedBeforePause;
        if (activeTimer.status === 'running' && activeTimer.startTimestamp) {
          elapsed += Math.floor((Date.now() - activeTimer.startTimestamp) / 1000);
        }

        return Math.max(0, activeTimer.duration - elapsed);
      },

      completeTimer: (taskTitle) =>
        set((state) => {
          const plannedMins = Math.round(state.activeTimer.duration / 60);
          const newSession: FocusSession = {
            id: Math.random().toString(36).substring(2, 9),
            duration: plannedMins,
            actualMinutes: plannedMins,
            linkedTaskId: state.activeTimer.linkedTaskId,
            linkedGoalId: null,
            completedAt: new Date().toISOString(),
            status: 'completed',
            taskTitle: taskTitle,
          };

          return {
            sessions: [newSession, ...state.sessions],
            activeTimer: {
              ...state.activeTimer,
              status: 'completed',
              startTimestamp: null,
              elapsedBeforePause: state.activeTimer.duration,
            },
          };
        }),

      stopTimer: (recordSession = true, taskTitle) =>
        set((state) => {
          let totalElapsed = state.activeTimer.elapsedBeforePause;
          if (state.activeTimer.status === 'running' && state.activeTimer.startTimestamp) {
            totalElapsed += Math.floor((Date.now() - state.activeTimer.startTimestamp) / 1000);
          }

          const actualMinutes = Math.max(1, Math.round(totalElapsed / 60));
          const plannedMins = Math.round(state.activeTimer.duration / 60);

          let updatedSessions = state.sessions;
          if (recordSession && totalElapsed >= 30) {
            const newSession: FocusSession = {
              id: Math.random().toString(36).substring(2, 9),
              duration: plannedMins,
              actualMinutes,
              linkedTaskId: state.activeTimer.linkedTaskId,
              linkedGoalId: null,
              completedAt: new Date().toISOString(),
              status: totalElapsed >= state.activeTimer.duration * 0.9 ? 'completed' : 'interrupted',
              taskTitle: taskTitle,
            };
            updatedSessions = [newSession, ...state.sessions];
          }

          return {
            sessions: updatedSessions,
            activeTimer: {
              ...state.activeTimer,
              status: 'idle',
              startTimestamp: null,
              elapsedBeforePause: 0,
            },
          };
        }),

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
        set({ sessions: seedFocusSessions(), activeTimer: defaultActiveTimer });
      },

      resetToDemo: () => {
        set({ sessions: seedFocusSessions(), activeTimer: defaultActiveTimer });
      },
    }),
    {
      name: 'dayflow-focus',
    }
  )
);
