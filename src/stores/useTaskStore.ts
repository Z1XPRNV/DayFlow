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
          tasks: [...state.tasks, task],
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
