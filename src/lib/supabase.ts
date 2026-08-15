import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { mockSupabase } from './mockSupabase';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl && 
  supabaseAnonKey && 
  supabaseUrl !== 'https://your-project-ref.supabase.co' &&
  !supabaseUrl.includes('your-project-ref')
);

// Real Supabase client instance (used when configured)
export const rawSupabase: SupabaseClient = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : createClient(
      supabaseUrl || 'https://placeholder.supabase.co',
      supabaseAnonKey || 'placeholder-key',
      {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: false,
        },
      }
    );

// Exported client: uses live Supabase if credentials are provided, or mockSupabase for seamless local development
export const supabase = isSupabaseConfigured ? rawSupabase : (mockSupabase as any);

export interface DatabaseProfile {
  id: string;
  display_name: string;
  avatar_url: string | null;
  timezone: string;
  date_format: string;
  time_format: string;
  theme: string;
  working_hours_start: string;
  working_hours_end: string;
  energy_pattern: string;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface DatabaseTask {
  id: string;
  user_id: string;
  title: string;
  description: string;
  status: 'backlog' | 'today' | 'in-progress' | 'done';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  category: 'work' | 'personal' | 'health' | 'learning' | 'finance' | 'creative';
  due_date: string | null;
  due_time: string | null;
  completed_at: string | null;
  order_index: number;
  created_at: string;
  updated_at: string;
}

export interface DatabaseHabit {
  id: string;
  user_id: string;
  name: string;
  icon: string;
  color: string;
  frequency: 'daily' | 'weekdays' | 'weekends' | 'custom';
  target_days: number[];
  created_at: string;
}

export interface DatabaseHabitCompletion {
  id: string;
  user_id: string;
  habit_id: string;
  date: string;
  completed_at: string;
}

export interface DatabaseGoal {
  id: string;
  user_id: string;
  title: string;
  description: string;
  category: 'career' | 'health' | 'learning' | 'financial' | 'personal' | 'creative';
  status: 'active' | 'completed' | 'paused';
  target_date: string;
  created_at: string;
  updated_at: string;
}

export interface DatabaseGoalMilestone {
  id: string;
  user_id: string;
  goal_id: string;
  title: string;
  completed: boolean;
  completed_at: string | null;
  created_at: string;
}

export interface DatabasePlannerBlock {
  id: string;
  user_id: string;
  title: string;
  category: 'deep-work' | 'meeting' | 'exercise' | 'personal' | 'study' | 'break';
  date: string;
  start_time: string;
  end_time: string;
  created_at: string;
}

export interface DatabaseFocusSession {
  id: string;
  user_id: string;
  duration: number;
  actual_minutes: number;
  linked_task_id: string | null;
  linked_goal_id: string | null;
  task_title: string | null;
  status: 'completed' | 'interrupted';
  completed_at: string;
  created_at: string;
}
