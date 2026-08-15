import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Goal, GoalStatus } from '../types';
import { seedGoals } from '../data/seed';

interface GoalState {
  goals: Goal[];
  addGoal: (goal: Goal) => void;
  updateGoal: (id: string, updates: Partial<Goal>) => void;
  deleteGoal: (id: string) => void;
  toggleMilestone: (goalId: string, milestoneId: string) => void;
  getGoalsByStatus: (status: GoalStatus) => Goal[];
  getGoalProgress: (goalId: string) => number;
  seedDemoData: () => void;
  resetToDemo: () => void;
}

export const useGoalStore = create<GoalState>()(
  persist(
    (set, get) => ({
      goals: [],
      addGoal: (goal) =>
        set((state) => ({
          goals: [...state.goals, goal],
        })),
      updateGoal: (id, updates) =>
        set((state) => ({
          goals: state.goals.map((g) => {
            if (g.id === id) {
              const updated = { ...g, ...updates, updatedAt: new Date().toISOString() };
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
        })),
      deleteGoal: (id) =>
        set((state) => ({
          goals: state.goals.filter((g) => g.id !== id),
        })),
      toggleMilestone: (goalId, milestoneId) =>
        set((state) => ({
          goals: state.goals.map((g) => {
            if (g.id === goalId) {
              const newMilestones = g.milestones.map((m) =>
                m.id === milestoneId
                  ? { ...m, completed: !m.completed, completedAt: m.completed ? null : new Date().toISOString() }
                  : m
              );
              
              const allDone = newMilestones.length > 0 && newMilestones.every((m) => m.completed);
              let newStatus = g.status;
              if (allDone) {
                newStatus = 'completed';
              } else if (g.status === 'completed' && !allDone) {
                newStatus = 'active';
              }

              return {
                ...g,
                milestones: newMilestones,
                status: newStatus,
                updatedAt: new Date().toISOString(),
              };
            }
            return g;
          }),
        })),
      getGoalsByStatus: (status) => {
        return get().goals.filter((g) => g.status === status);
      },
      getGoalProgress: (goalId) => {
        const goal = get().goals.find((g) => g.id === goalId);
        if (!goal || goal.milestones.length === 0) return 0;
        const completed = goal.milestones.filter((m) => m.completed).length;
        return Math.round((completed / goal.milestones.length) * 100);
      },
      seedDemoData: () => {
        set({ goals: seedGoals() });
      },
      resetToDemo: () => {
        set({ goals: seedGoals() });
      },
    }),
    {
      name: 'dayflow-goals',
    }
  )
);
