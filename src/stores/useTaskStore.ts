import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Task, TaskStatus } from '../types';
import { isToday, parseISO } from 'date-fns';
import { seedTasks } from '../data/seed';

interface TaskState {
  tasks: Task[];
  addTask: (task: Task) => void;
  updateTask: (id: string, updates: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  toggleComplete: (id: string) => void;
  setTasks: (tasks: Task[]) => void;
  reorderTasks: (activeId: string, overId: string) => void;
  moveTask: (taskId: string, targetStatus: TaskStatus, targetIndex?: number) => void;
  getTasksByStatus: (status: TaskStatus) => Task[];
  getTasksForToday: () => Task[];
  searchTasks: (query: string) => Task[];
  filterTasks: (filters: { category?: string; priority?: string }) => Task[];
  seedDemoData: () => void;
  resetToDemo: () => void;
}

export const useTaskStore = create<TaskState>()(
  persist(
    (set, get) => ({
      tasks: [],
      addTask: (task) =>
        set((state) => ({
          tasks: [...state.tasks, { ...task, order: task.order ?? state.tasks.length }],
        })),
      updateTask: (id, updates) =>
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === id ? { ...t, ...updates, updatedAt: new Date().toISOString() } : t
          ),
        })),
      deleteTask: (id) =>
        set((state) => ({
          tasks: state.tasks.filter((t) => t.id !== id),
        })),
      toggleComplete: (id) =>
        set((state) => ({
          tasks: state.tasks.map((t) => {
            if (t.id === id) {
              const isDone = t.status === 'done';
              return {
                ...t,
                status: isDone ? 'today' : 'done',
                completedAt: isDone ? null : new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              };
            }
            return t;
          }),
        })),
      setTasks: (tasks) => set({ tasks }),
      reorderTasks: (activeId, overId) =>
        set((state) => {
          const oldIndex = state.tasks.findIndex((t) => t.id === activeId);
          const newIndex = state.tasks.findIndex((t) => t.id === overId);
          if (oldIndex === -1 || newIndex === -1) return state;

          const newTasks = [...state.tasks];
          const [movedTask] = newTasks.splice(oldIndex, 1);
          newTasks.splice(newIndex, 0, movedTask);
          return { tasks: newTasks };
        }),
      moveTask: (taskId, targetStatus, targetIndex) =>
        set((state) => {
          const task = state.tasks.find((t) => t.id === taskId);
          if (!task) return state;

          const isCompleted = targetStatus === 'done';
          const updatedTask: Task = {
            ...task,
            status: targetStatus,
            completedAt: isCompleted ? (task.completedAt || new Date().toISOString()) : null,
            updatedAt: new Date().toISOString(),
          };

          const remainingTasks = state.tasks.filter((t) => t.id !== taskId);
          
          if (targetIndex === undefined) {
            return { tasks: [...remainingTasks, updatedTask] };
          }

          // Insert relative to tasks in the target status
          const targetStatusTasks = remainingTasks.filter((t) => t.status === targetStatus);
          const otherTasks = remainingTasks.filter((t) => t.status !== targetStatus);

          const clampedIndex = Math.max(0, Math.min(targetIndex, targetStatusTasks.length));
          targetStatusTasks.splice(clampedIndex, 0, updatedTask);

          return { tasks: [...otherTasks, ...targetStatusTasks] };
        }),
      getTasksByStatus: (status) => {
        return get().tasks.filter((t) => t.status === status);
      },
      getTasksForToday: () => {
        return get().tasks.filter(
          (t) =>
            t.status === 'today' ||
            t.status === 'in-progress' ||
            (t.dueDate && isToday(parseISO(t.dueDate)))
        );
      },
      searchTasks: (query) => {
        const lowerQuery = query.toLowerCase();
        return get().tasks.filter(
          (t) =>
            t.title.toLowerCase().includes(lowerQuery) ||
            t.description.toLowerCase().includes(lowerQuery)
        );
      },
      filterTasks: ({ category, priority }) => {
        return get().tasks.filter((t) => {
          let match = true;
          if (category && t.category !== category) match = false;
          if (priority && t.priority !== priority) match = false;
          return match;
        });
      },
      seedDemoData: () => {
        const tasks = seedTasks();
        set({ tasks });
      },
      resetToDemo: () => {
        set({ tasks: seedTasks() });
      },
    }),
    {
      name: 'dayflow-tasks',
    }
  )
);
