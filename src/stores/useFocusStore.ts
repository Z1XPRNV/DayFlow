import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { FocusSession, ActiveTimerState } from '../types';
import { parseISO, isSameDay, isWithinInterval, startOfDay, endOfDay } from 'date-fns';
import { generateUUID, isValidUUID } from '../lib/utils';
import { seedFocusSessions } from '../data/seed';
import { supabase } from '../lib/supabase';
import { useAuthStore } from './useAuthStore';

interface FocusState {
  sessions: FocusSession[];
  activeTimer: ActiveTimerState;
  isLoading: boolean;
  fetchSessions: () => Promise<void>;
  addSession: (session: FocusSession) => Promise<void>;
  startTimer: (durationSeconds?: number, linkedTaskId?: string | null) => void;
  pauseTimer: () => void;
  resumeTimer: () => void;
  resetTimer: (newDuration?: number) => void;
  setDuration: (durationSeconds: number) => void;
  setLinkedTaskId: (taskId: string | null) => void;
  stopTimer: (recordSession?: boolean, taskTitle?: string) => Promise<void>;
  completeTimer: (taskTitle?: string) => Promise<void>;
  getRemainingSeconds: () => number;
  getSessionsForDate: (date: string | Date) => FocusSession[];
  getTotalFocusMinutes: (days: number) => number;
  getSessionsInRange: (startDate: Date, endDate: Date) => FocusSession[];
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

const defaultActiveTimer: ActiveTimerState = {
  status: 'idle',
  duration: 25 * 60,
  startTimestamp: null,
  elapsedBeforePause: 0,
  linkedTaskId: null,
};

function dbToSession(row: any): FocusSession {
  return {
    id: row.id,
    duration: row.duration,
    actualMinutes: row.actual_minutes,
    linkedTaskId: row.linked_task_id || null,
    linkedGoalId: row.linked_goal_id || null,
    taskTitle: row.task_title || undefined,
    status: row.status || 'completed',
    completedAt: row.completed_at,
  };
}

export const useFocusStore = create<FocusState>()(
  persist(
    (set, get) => ({
      sessions: [],
      activeTimer: defaultActiveTimer,
      isLoading: false,

      fetchSessions: async () => {
        const user = await getAuthUser();
        if (!user) {
          set({ sessions: [] });
          return;
        }

        set({ isLoading: true });
        try {
          const { data, error } = await supabase
            .from('focus_sessions')
            .select('*')
            .eq('user_id', user.id)
            .order('completed_at', { ascending: false });

          if (data) {
            set({ sessions: data.map(dbToSession) });
          }
          if (error) {
            console.error('CRITICAL: Error fetching focus sessions from Supabase:', error.message);
          }
        } catch (err) {
          console.error('Fetch focus sessions exception:', err);
        } finally {
          set({ isLoading: false });
        }
      },

      addSession: async (session) => {
        const user = await getAuthUser();
        const sessionId = isValidUUID(session.id) ? session.id : generateUUID();
        const newSession: FocusSession = {
          ...session,
          id: sessionId,
          completedAt: session.completedAt || new Date().toISOString(),
        };

        set((state) => ({
          sessions: [newSession, ...state.sessions],
        }));

        if (user) {
          try {
            const { error } = await supabase.from('focus_sessions').insert({
              id: newSession.id,
              user_id: user.id,
              duration: newSession.duration,
              actual_minutes: newSession.actualMinutes,
              linked_task_id: isValidUUID(newSession.linkedTaskId) ? newSession.linkedTaskId : null,
              linked_goal_id: isValidUUID(newSession.linkedGoalId) ? newSession.linkedGoalId : null,
              task_title: newSession.taskTitle || null,
              status: newSession.status || 'completed',
              completed_at: newSession.completedAt,
            });

            if (error) {
              console.error('CRITICAL: Supabase focus_sessions.insert failed:', error.message, error.details);
              set((state) => ({ sessions: state.sessions.filter((s) => s.id !== newSession.id) }));
              throw new Error(`Failed to save focus session to database: ${error.message}`);
            }
          } catch (err) {
            console.error('Error adding focus session to Supabase:', err);
            throw err;
          }
        }
      },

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

      completeTimer: async (taskTitle) => {
        const state = get();
        const plannedMins = Math.round(state.activeTimer.duration / 60);
        const newSession: FocusSession = {
          id: generateUUID(),
          duration: plannedMins,
          actualMinutes: plannedMins,
          linkedTaskId: state.activeTimer.linkedTaskId,
          linkedGoalId: null,
          completedAt: new Date().toISOString(),
          status: 'completed',
          taskTitle: taskTitle,
        };

        set({
          activeTimer: {
            ...state.activeTimer,
            status: 'completed',
            startTimestamp: null,
          },
        });

        await get().addSession(newSession);
      },

      stopTimer: async (recordSession = true, taskTitle) => {
        const state = get();
        const remaining = get().getRemainingSeconds();
        const totalDuration = state.activeTimer.duration;
        const elapsedSeconds = totalDuration - remaining;
        const actualMinutes = Math.max(1, Math.round(elapsedSeconds / 60));
        const plannedMinutes = Math.round(totalDuration / 60);

        set({
          activeTimer: {
            ...state.activeTimer,
            status: 'idle',
            startTimestamp: null,
            elapsedBeforePause: 0,
          },
        });

        if (recordSession && actualMinutes > 0) {
          const newSession: FocusSession = {
            id: generateUUID(),
            duration: plannedMinutes,
            actualMinutes: actualMinutes,
            linkedTaskId: state.activeTimer.linkedTaskId,
            linkedGoalId: null,
            completedAt: new Date().toISOString(),
            status: 'interrupted',
            taskTitle: taskTitle,
          };
          await get().addSession(newSession);
        }
      },

      getSessionsForDate: (date) => {
        const d = typeof date === 'string' ? parseISO(date) : date;
        return get().sessions.filter((s) => isSameDay(parseISO(s.completedAt), d));
      },

      getTotalFocusMinutes: (days) => {
        const { sessions } = get();
        if (days === 0) return 0;
        const now = new Date();
        const start = startOfDay(new Date(now.getTime() - (days - 1) * 24 * 60 * 60 * 1000));
        const end = endOfDay(now);

        return sessions
          .filter((s) => isWithinInterval(parseISO(s.completedAt), { start, end }))
          .reduce((total, s) => total + (s.actualMinutes || s.duration), 0);
      },

      getSessionsInRange: (startDate, endDate) => {
        return get().sessions.filter((s) =>
          isWithinInterval(parseISO(s.completedAt), {
            start: startOfDay(startDate),
            end: endOfDay(endDate),
          })
        );
      },

      seedDemoData: async () => {
        const user = await getAuthUser();
        const demo = seedFocusSessions();
        set({ sessions: demo });

        if (user) {
          const rows = demo.map((s) => ({
            id: s.id,
            user_id: user.id,
            duration: s.duration,
            actual_minutes: s.actualMinutes,
            linked_task_id: isValidUUID(s.linkedTaskId) ? s.linkedTaskId : null,
            linked_goal_id: isValidUUID(s.linkedGoalId) ? s.linkedGoalId : null,
            task_title: s.taskTitle || null,
            status: s.status || 'completed',
            completed_at: s.completedAt,
          }));
          const { error } = await supabase.from('focus_sessions').insert(rows);
          if (error) console.error('Error seeding focus sessions:', error.message);
        }
      },

      resetToDemo: async () => {
        await get().resetAllData();
        await get().seedDemoData();
      },

      resetAllData: async () => {
        const user = await getAuthUser();
        set({ sessions: [] });

        if (user) {
          const { error } = await supabase.from('focus_sessions').delete().eq('user_id', user.id);
          if (error) console.error('Error deleting focus sessions:', error.message);
        }
      },
    }),
    {
      name: 'dayflow-active-timer-state',
      partialize: (state) => ({ activeTimer: state.activeTimer }),
    }
  )
);
