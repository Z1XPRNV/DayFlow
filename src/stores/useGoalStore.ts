import { create } from 'zustand';
import { nanoid } from 'nanoid';
import type { Goal, Milestone, GoalStatus } from '../types';
import { seedGoals } from '../data/seed';
import { supabase } from '../lib/supabase';
import { useAuthStore } from './useAuthStore';

interface GoalState {
  goals: Goal[];
  isLoading: boolean;
  fetchGoals: () => Promise<void>;
  addGoal: (goal: Goal) => Promise<void>;
  updateGoal: (id: string, updates: Partial<Goal>) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;
  toggleMilestone: (goalId: string, milestoneId: string) => Promise<void>;
  getGoalsByStatus: (status: GoalStatus) => Goal[];
  getGoalProgress: (goalId: string) => number;
  seedDemoData: () => Promise<void>;
  resetToDemo: () => Promise<void>;
  resetAllData: () => Promise<void>;
}

export const useGoalStore = create<GoalState>((set, get) => ({
  goals: [],
  isLoading: false,

  fetchGoals: async () => {
    const user = useAuthStore.getState().user;
    if (!user) {
      set({ goals: [] });
      return;
    }

    set({ isLoading: true });
    try {
      const [goalsRes, milestonesRes] = await Promise.all([
        supabase.from('goals').select('*').eq('user_id', user.id).order('created_at', { ascending: true }),
        supabase.from('goal_milestones').select('*').eq('user_id', user.id).order('created_at', { ascending: true }),
      ]);

      if (goalsRes.data) {
        const milestones = milestonesRes.data || [];
        const combinedGoals: Goal[] = goalsRes.data.map((g: any) => ({
          id: g.id,
          title: g.title,
          description: g.description || '',
          category: g.category,
          status: g.status,
          targetDate: g.target_date,
          createdAt: g.created_at,
          updatedAt: g.updated_at,
          milestones: milestones
            .filter((m: any) => m.goal_id === g.id)
            .map((m: any) => ({
              id: m.id,
              title: m.title,
              completed: m.completed,
              completedAt: m.completed_at || null,
            })),
        }));

        set({ goals: combinedGoals });
      }
    } catch (err) {
      console.error('Error fetching goals from Supabase:', err);
    } finally {
      set({ isLoading: false });
    }
  },

  addGoal: async (goal) => {
    const user = useAuthStore.getState().user;
    const now = new Date().toISOString();
    const newGoal: Goal = {
      ...goal,
      id: goal.id || nanoid(10),
      createdAt: goal.createdAt || now,
      updatedAt: goal.updatedAt || now,
      milestones: goal.milestones.map(m => ({
        ...m,
        id: m.id || nanoid(8),
      })),
    };

    set((state) => ({
      goals: [...state.goals, newGoal],
    }));

    if (user) {
      try {
        await supabase.from('goals').insert({
          id: newGoal.id,
          user_id: user.id,
          title: newGoal.title,
          description: newGoal.description,
          category: newGoal.category,
          status: newGoal.status,
          target_date: newGoal.targetDate,
          created_at: newGoal.createdAt,
          updated_at: newGoal.updatedAt,
        });

        if (newGoal.milestones.length > 0) {
          const milestoneRows = newGoal.milestones.map(m => ({
            id: m.id,
            user_id: user.id,
            goal_id: newGoal.id,
            title: m.title,
            completed: m.completed,
            completed_at: m.completedAt,
          }));
          await supabase.from('goal_milestones').insert(milestoneRows);
        }
      } catch (err) {
        console.error('Error adding goal to Supabase:', err);
      }
    }
  },

  updateGoal: async (id, updates) => {
    const user = useAuthStore.getState().user;
    const now = new Date().toISOString();

    set((state) => ({
      goals: state.goals.map((g) => {
        if (g.id === id) {
          const updated = { ...g, ...updates, updatedAt: now };
          if (updated.milestones && updated.milestones.length > 0) {
            const allDone = updated.milestones.every((m) => m.completed);
            if (allDone && updated.status !== 'completed') {
              updated.status = 'completed';
            } else if (!allDone && updated.status === 'completed') {
              updated.status = 'active';
            }
          }
          return updated;
        }
        return g;
      }),
    }));

    if (user) {
      try {
        const dbUpdates: any = { updated_at: now };
        if (updates.title !== undefined) dbUpdates.title = updates.title;
        if (updates.description !== undefined) dbUpdates.description = updates.description;
        if (updates.category !== undefined) dbUpdates.category = updates.category;
        if (updates.status !== undefined) dbUpdates.status = updates.status;
        if (updates.targetDate !== undefined) dbUpdates.target_date = updates.targetDate;

        await supabase.from('goals').update(dbUpdates).eq('id', id);

        if (updates.milestones) {
          // Re-sync milestones
          await supabase.from('goal_milestones').delete().eq('goal_id', id);
          if (updates.milestones.length > 0) {
            const milestoneRows = updates.milestones.map(m => ({
              id: m.id,
              user_id: user.id,
              goal_id: id,
              title: m.title,
              completed: m.completed,
              completed_at: m.completedAt,
            }));
            await supabase.from('goal_milestones').insert(milestoneRows);
          }
        }
      } catch (err) {
        console.error('Error updating goal in Supabase:', err);
      }
    }
  },

  deleteGoal: async (id) => {
    const user = useAuthStore.getState().user;

    set((state) => ({
      goals: state.goals.filter((g) => g.id !== id),
    }));

    if (user) {
      try {
        await supabase.from('goals').delete().eq('id', id);
      } catch (err) {
        console.error('Error deleting goal from Supabase:', err);
      }
    }
  },

  toggleMilestone: async (goalId, milestoneId) => {
    const user = useAuthStore.getState().user;
    const now = new Date().toISOString();

    let updatedMilestone: Milestone | null = null;
    let newStatus: GoalStatus = 'active';

    set((state) => ({
      goals: state.goals.map((g) => {
        if (g.id === goalId) {
          const newMilestones = g.milestones.map((m) => {
            if (m.id === milestoneId) {
              const toggled = {
                ...m,
                completed: !m.completed,
                completedAt: !m.completed ? now : null,
              };
              updatedMilestone = toggled;
              return toggled;
            }
            return m;
          });

          const allDone = newMilestones.length > 0 && newMilestones.every((m) => m.completed);
          if (allDone) {
            newStatus = 'completed';
          } else if (g.status === 'completed' && !allDone) {
            newStatus = 'active';
          } else {
            newStatus = g.status;
          }

          return {
            ...g,
            milestones: newMilestones,
            status: newStatus,
            updatedAt: now,
          };
        }
        return g;
      }),
    }));

    if (user && updatedMilestone) {
      try {
        await Promise.all([
          supabase.from('goal_milestones').update({
            completed: (updatedMilestone as Milestone).completed,
            completed_at: (updatedMilestone as Milestone).completedAt,
          }).eq('id', milestoneId),
          supabase.from('goals').update({
            status: newStatus,
            updated_at: now,
          }).eq('id', goalId),
        ]);
      } catch (err) {
        console.error('Error updating milestone in Supabase:', err);
      }
    }
  },

  getGoalsByStatus: (status) => {
    return get().goals.filter((g) => g.status === status);
  },

  getGoalProgress: (goalId) => {
    const goal = get().goals.find((g) => g.id === goalId);
    if (!goal || goal.milestones.length === 0) return 0;
    const completed = goal.milestones.filter((m) => m.completed).length;
    return Math.round((completed / goal.milestones.length) * 100);
  },

  seedDemoData: async () => {
    const user = useAuthStore.getState().user;
    const demo = seedGoals();

    set({ goals: demo });

    if (user) {
      const goalRows = demo.map(g => ({
        id: g.id,
        user_id: user.id,
        title: g.title,
        description: g.description,
        category: g.category,
        status: g.status,
        target_date: g.targetDate,
        created_at: g.createdAt,
        updated_at: g.updatedAt,
      }));

      const milestoneRows: any[] = [];
      demo.forEach(g => {
        g.milestones.forEach(m => {
          milestoneRows.push({
            id: m.id,
            user_id: user.id,
            goal_id: g.id,
            title: m.title,
            completed: m.completed,
            completed_at: m.completedAt,
          });
        });
      });

      await supabase.from('goals').insert(goalRows);
      if (milestoneRows.length > 0) {
        await supabase.from('goal_milestones').insert(milestoneRows);
      }
    }
  },

  resetToDemo: async () => {
    await get().resetAllData();
    await get().seedDemoData();
  },

  resetAllData: async () => {
    const user = useAuthStore.getState().user;
    set({ goals: [] });

    if (user) {
      await supabase.from('goals').delete().eq('user_id', user.id);
      await supabase.from('goal_milestones').delete().eq('user_id', user.id);
    }
  },
}));
