import { create } from 'zustand';
import type { Task, TaskStatus } from '../types';
import { isToday, parseISO, format } from 'date-fns';
import { seedTasks } from '../data/seed';
import { supabase } from '../lib/supabase';
import { useAuthStore } from './useAuthStore';
import { generateUUID, isValidUUID } from '../lib/utils';

interface TaskState {
  tasks: Task[];
  isLoading: boolean;
  fetchTasks: () => Promise<void>;
  addTask: (task: Task) => Promise<void>;
  updateTask: (id: string, updates: Partial<Task>) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  toggleComplete: (id: string) => Promise<void>;
  setTasks: (tasks: Task[]) => void;
  reorderTasks: (activeId: string, overId: string) => Promise<void>;
  moveTask: (taskId: string, targetStatus: TaskStatus, targetIndex?: number) => Promise<void>;
  getTasksByStatus: (status: TaskStatus) => Task[];
  getTasksForToday: () => Task[];
  searchTasks: (query: string) => Task[];
  filterTasks: (filters: { category?: string; priority?: string }) => Task[];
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

function dbToTask(row: any): Task {
  return {
    id: row.id,
    title: row.title,
    description: row.description || '',
    status: row.status,
    priority: row.priority,
    category: row.category,
    dueDate: row.due_date || null,
    dueTime: row.due_time || null,
    completedAt: row.completed_at || null,
    order: row.order_index ?? 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function taskToDb(task: Task, userId: string) {
  return {
    id: isValidUUID(task.id) ? task.id : generateUUID(),
    user_id: userId,
    title: task.title,
    description: task.description || '',
    status: task.status,
    priority: task.priority,
    category: task.category,
    due_date: task.dueDate || null,
    due_time: task.dueTime || null,
    completed_at: task.completedAt || null,
    order_index: task.order ?? 0,
    created_at: task.createdAt,
    updated_at: task.updatedAt,
  };
}

export const useTaskStore = create<TaskState>((set, get) => ({
  tasks: [],
  isLoading: false,

  fetchTasks: async () => {
    const user = await getAuthUser();
    if (!user) {
      set({ tasks: [] });
      return;
    }

    set({ isLoading: true });
    try {
      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .eq('user_id', user.id)
        .order('order_index', { ascending: true });

      if (error) {
        console.error('CRITICAL: Error fetching tasks from Supabase:', error.message, error.details);
      } else if (data) {
        set({ tasks: data.map(dbToTask) });
      }
    } catch (err) {
      console.error('Fetch tasks exception:', err);
    } finally {
      set({ isLoading: false });
    }
  },

  addTask: async (task) => {
    const user = await getAuthUser();
    const taskId = isValidUUID(task.id) ? task.id : generateUUID();
    const newTask: Task = {
      ...task,
      id: taskId,
      order: task.order ?? get().tasks.length,
      createdAt: task.createdAt || new Date().toISOString(),
      updatedAt: task.updatedAt || new Date().toISOString(),
    };

    // Optimistic UI update
    set((state) => ({
      tasks: [...state.tasks, newTask],
    }));

    if (user) {
      try {
        const row = taskToDb(newTask, user.id);
        const { error } = await supabase.from('tasks').insert(row);
        if (error) {
          console.error('CRITICAL: Supabase tasks.insert failed:', error.message, error.details, error.hint);
          // Revert optimistic update on database error
          set((state) => ({ tasks: state.tasks.filter((t) => t.id !== newTask.id) }));
          throw new Error(`Failed to save task to database: ${error.message}`);
        }
      } catch (err) {
        console.error('Error adding task to Supabase:', err);
        throw err;
      }
    }
  },

  updateTask: async (id, updates) => {
    const user = await getAuthUser();
    const now = new Date().toISOString();
    const previousTasks = get().tasks;

    // Optimistic UI update
    set((state) => ({
      tasks: state.tasks.map((t) =>
        t.id === id ? { ...t, ...updates, updatedAt: now } : t
      ),
    }));

    if (user) {
      try {
        const dbUpdates: any = { updated_at: now };
        if (updates.title !== undefined) dbUpdates.title = updates.title;
        if (updates.description !== undefined) dbUpdates.description = updates.description;
        if (updates.status !== undefined) dbUpdates.status = updates.status;
        if (updates.priority !== undefined) dbUpdates.priority = updates.priority;
        if (updates.category !== undefined) dbUpdates.category = updates.category;
        if (updates.dueDate !== undefined) dbUpdates.due_date = updates.dueDate;
        if (updates.dueTime !== undefined) dbUpdates.due_time = updates.dueTime;
        if (updates.completedAt !== undefined) dbUpdates.completed_at = updates.completedAt;
        if (updates.order !== undefined) dbUpdates.order_index = updates.order;

        const { error } = await supabase.from('tasks').update(dbUpdates).eq('id', id);
        if (error) {
          console.error('CRITICAL: Supabase tasks.update failed:', error.message, error.details);
          // Revert on error
          set({ tasks: previousTasks });
        }
      } catch (err) {
        console.error('Error updating task in Supabase:', err);
      }
    }
  },

  deleteTask: async (id) => {
    const user = await getAuthUser();
    const previousTasks = get().tasks;

    // Optimistic UI update
    set((state) => ({
      tasks: state.tasks.filter((t) => t.id !== id),
    }));

    if (user) {
      try {
        const { error } = await supabase.from('tasks').delete().eq('id', id);
        if (error) {
          console.error('CRITICAL: Supabase tasks.delete failed:', error.message);
          set({ tasks: previousTasks });
        }
      } catch (err) {
        console.error('Error deleting task in Supabase:', err);
      }
    }
  },

  toggleComplete: async (id) => {
    const task = get().tasks.find((t) => t.id === id);
    if (!task) return;

    const isDone = task.status === 'done';
    const newStatus: TaskStatus = isDone ? 'today' : 'done';
    const completedAt = isDone ? null : new Date().toISOString();

    await get().updateTask(id, {
      status: newStatus,
      completedAt,
    });
  },

  setTasks: (tasks) => set({ tasks }),

  reorderTasks: async (activeId, overId) => {
    const oldIndex = get().tasks.findIndex((t) => t.id === activeId);
    const newIndex = get().tasks.findIndex((t) => t.id === overId);
    if (oldIndex === -1 || newIndex === -1) return;

    const newTasks = [...get().tasks];
    const [movedTask] = newTasks.splice(oldIndex, 1);
    newTasks.splice(newIndex, 0, movedTask);

    const reordered = newTasks.map((t, idx) => ({ ...t, order: idx }));
    set({ tasks: reordered });

    const user = await getAuthUser();
    if (user) {
      try {
        for (const t of reordered) {
          const { error } = await supabase.from('tasks').update({ order_index: t.order }).eq('id', t.id);
          if (error) {
            console.error('Error updating task order in Supabase:', error.message);
          }
        }
      } catch (err) {
        console.error('Reorder tasks exception:', err);
      }
    }
  },

  moveTask: async (taskId, targetStatus, targetIndex) => {
    const task = get().tasks.find((t) => t.id === taskId);
    if (!task) return;

    const isCompleted = targetStatus === 'done';
    const updatedTask: Task = {
      ...task,
      status: targetStatus,
      completedAt: isCompleted ? (task.completedAt || new Date().toISOString()) : null,
      updatedAt: new Date().toISOString(),
    };

    const remainingTasks = get().tasks.filter((t) => t.id !== taskId);
    let newTasksList: Task[] = [];

    if (targetIndex === undefined) {
      newTasksList = [...remainingTasks, updatedTask];
    } else {
      const targetStatusTasks = remainingTasks.filter((t) => t.status === targetStatus);
      const otherTasks = remainingTasks.filter((t) => t.status !== targetStatus);
      const clampedIndex = Math.max(0, Math.min(targetIndex, targetStatusTasks.length));
      targetStatusTasks.splice(clampedIndex, 0, updatedTask);
      newTasksList = [...otherTasks, ...targetStatusTasks];
    }

    const reindexed = newTasksList.map((t, idx) => ({ ...t, order: idx }));
    set({ tasks: reindexed });

    const user = await getAuthUser();
    if (user) {
      try {
        const { error } = await supabase.from('tasks').update({
          status: updatedTask.status,
          completed_at: updatedTask.completedAt,
          order_index: reindexed.find((t) => t.id === taskId)?.order ?? 0,
          updated_at: updatedTask.updatedAt,
        }).eq('id', taskId);

        if (error) {
          console.error('CRITICAL: Supabase moveTask failed:', error.message);
        }
      } catch (err) {
        console.error('Move task exception:', err);
      }
    }
  },

  getTasksByStatus: (status) => {
    return get().tasks.filter((t) => t.status === status);
  },

  getTasksForToday: () => {
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    return get().tasks.filter((t) => {
      if (t.status === 'today' || t.status === 'in-progress') return true;
      if (t.dueDate && (t.dueDate === todayStr || t.dueDate.startsWith(todayStr))) return true;
      if (t.status === 'done' && t.completedAt && t.completedAt.startsWith(todayStr)) return true;
      if (t.dueDate) {
        try {
          return isToday(parseISO(t.dueDate.includes('T') ? t.dueDate : `${t.dueDate}T00:00:00`));
        } catch {
          return false;
        }
      }
      return false;
    });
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

  seedDemoData: async () => {
    const demo = seedTasks();
    const user = await getAuthUser();
    set({ tasks: demo });

    if (user) {
      const rows = demo.map((t) => taskToDb(t, user.id));
      const { error } = await supabase.from('tasks').insert(rows);
      if (error) {
        console.error('Error seeding tasks to Supabase:', error.message);
      }
    }
  },

  resetToDemo: async () => {
    await get().resetAllData();
    await get().seedDemoData();
  },

  resetAllData: async () => {
    const user = await getAuthUser();
    set({ tasks: [] });

    if (user) {
      const { error } = await supabase.from('tasks').delete().eq('user_id', user.id);
      if (error) {
        console.error('Error clearing tasks from Supabase:', error.message);
      }
    }
  },
}));
