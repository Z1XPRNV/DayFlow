import { create } from 'zustand';
import type { Goal, Milestone, GoalStatus } from '../types';
import { generateUUID, isValidUUID } from '../lib/utils';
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

export const useGoalStore = create<GoalState>((set, get) => ({
  goals: [],
  isLoading: false,

  fetchGoals: async () => {
    const user = await getAuthUser();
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

      if (goalsRes.error) {
        console.error('CRITICAL: Error fetching goals from Supabase:', goalsRes.error.message);
      }

      if (milestonesRes.error) {
        console.error('CRITICAL: Error fetching milestones from Supabase:', milestonesRes.error.message);
      }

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
      console.error('Fetch goals exception:', err);
    } finally {
      set({ isLoading: false });
    }
  },

  addGoal: async (goal) => {
    const user = await getAuthUser();
    const now = new Date().toISOString();
    const goalId = isValidUUID(goal.id) ? goal.id : generateUUID();
    const newMilestones: Milestone[] = (goal.milestones || []).map((m) => ({
      ...m,
      id: isValidUUID(m.id) ? m.id : generateUUID(),
    }));

    const newGoal: Goal = {
      ...goal,
      id: goalId,
      createdAt: goal.createdAt || now,
      updatedAt: goal.updatedAt || now,
      milestones: newMilestones,
    };

    set((state) => ({
      goals: [...state.goals, newGoal],
    }));

    if (user) {
      try {
        const { error: goalErr } = await supabase.from('goals').insert({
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

        if (goalErr) {
          console.error('CRITICAL: Supabase goals.insert failed:', goalErr.message, goalErr.details);
          set((state) => ({ goals: state.goals.filter((g) => g.id !== newGoal.id) }));
          throw new Error(`Failed to save goal to database: ${goalErr.message}`);
        }

        if (newGoal.milestones.length > 0) {
          const milestoneRows = newGoal.milestones.map((m) => ({
            id: m.id,
            user_id: user.id,
            goal_id: newGoal.id,
            title: m.title,
            completed: m.completed,
            completed_at: m.completedAt,
          }));

          const { error: mileErr } = await supabase.from('goal_milestones').insert(milestoneRows);
          if (mileErr) {
            console.error('CRITICAL: Supabase goal_milestones.insert failed:', mileErr.message);
          }
        }
      } catch (err) {
        console.error('Error adding goal to Supabase:', err);
        throw err;
      }
    }
  },

  updateGoal: async (id, updates) => {
    const user = await getAuthUser();
    const now = new Date().toISOString();
    const previousGoals = get().goals;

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

        const { error: goalErr } = await supabase.from('goals').update(dbUpdates).eq('id', id);
        if (goalErr) {
          console.error('CRITICAL: Supabase goals.update failed:', goalErr.message);
          set({ goals: previousGoals });
        }

        if (updates.milestones) {
          // Re-sync milestones
          await supabase.from('goal_milestones').delete().eq('goal_id', id);
          if (updates.milestones.length > 0) {
            const milestoneRows = updates.milestones.map((m) => ({
              id: isValidUUID(m.id) ? m.id : generateUUID(),
              user_id: user.id,
              goal_id: id,
              title: m.title,
              completed: m.completed,
              completed_at: m.completedAt,
            }));
            const { error: mileErr } = await supabase.from('goal_milestones').insert(milestoneRows);
            if (mileErr) console.error('Error updating goal milestones in Supabase:', mileErr.message);
          }
        }
      } catch (err) {
        console.error('Error updating goal in Supabase:', err);
      }
    }
  },

  deleteGoal: async (id) => {
    const user = await getAuthUser();
    const previousGoals = get().goals;

    set((state) => ({
      goals: state.goals.filter((g) => g.id !== id),
    }));

    if (user) {
      try {
        const { error } = await supabase.from('goals').delete().eq('id', id);
        if (error) {
          console.error('CRITICAL: Supabase goals.delete failed:', error.message);
          set({ goals: previousGoals });
        }
      } catch (err) {
        console.error('Error deleting goal from Supabase:', err);
      }
    }
  },

  toggleMilestone: async (goalId, milestoneId) => {
    const user = await getAuthUser();
    const now = new Date().toISOString();
    const previousGoals = get().goals;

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
        const [mRes, gRes] = await Promise.all([
          supabase.from('goal_milestones').update({
            completed: (updatedMilestone as Milestone).completed,
            completed_at: (updatedMilestone as Milestone).completedAt,
          }).eq('id', milestoneId),
          supabase.from('goals').update({
            status: newStatus,
            updated_at: now,
          }).eq('id', goalId),
        ]);

        if (mRes.error || gRes.error) {
          console.error('Error updating milestone in Supabase:', mRes.error || gRes.error);
          set({ goals: previousGoals });
        }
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
    const user = await getAuthUser();
    const demo = seedGoals();

    set({ goals: demo });

    if (user) {
      const goalRows = demo.map((g) => ({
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
      demo.forEach((g) => {
        g.milestones.forEach((m) => {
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

      const { error: gErr } = await supabase.from('goals').insert(goalRows);
      if (gErr) console.error('Error seeding goals:', gErr.message);

      if (milestoneRows.length > 0) {
        const { error: mErr } = await supabase.from('goal_milestones').insert(milestoneRows);
        if (mErr) console.error('Error seeding goal milestones:', mErr.message);
      }
    }
  },

  resetToDemo: async () => {
    await get().resetAllData();
    await get().seedDemoData();
  },

  resetAllData: async () => {
    const user = await getAuthUser();
    set({ goals: [] });

    if (user) {
      await supabase.from('goals').delete().eq('user_id', user.id);
      await supabase.from('goal_milestones').delete().eq('user_id', user.id);
    }
  },
}));
