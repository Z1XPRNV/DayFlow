import { create } from 'zustand';
import type { User, Session } from '@supabase/supabase-js';
import { supabase, type DatabaseProfile } from '../lib/supabase';

interface AuthState {
  user: User | null;
  session: Session | null;
  profile: DatabaseProfile | null;
  isLoading: boolean;
  isInitialized: boolean;
  error: string | null;
  signIn: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signUp: (email: string, password: string, displayName?: string) => Promise<{ success: boolean; error?: string }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ success: boolean; error?: string }>;
  updatePassword: (password: string) => Promise<{ success: boolean; error?: string }>;
  updateProfile: (profile: Partial<DatabaseProfile>) => Promise<{ success: boolean; error?: string }>;
  fetchProfile: (userId: string) => Promise<DatabaseProfile | null>;
  deleteAccount: () => Promise<{ success: boolean; error?: string }>;
  initializeAuth: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  session: null,
  profile: null,
  isLoading: true,
  isInitialized: false,
  error: null,

  clearError: () => set({ error: null }),

  fetchProfile: async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId);

      if (error) {
        console.error('Error fetching profile from Supabase:', error.message);
        return null;
      }

      if (data && data.length > 0) {
        const profile = data[0] as DatabaseProfile;
        set({ profile });
        return profile;
      }

      // If no profile exists yet, create default profile
      const defaultProfile: DatabaseProfile = {
        id: userId,
        display_name: get().user?.user_metadata?.display_name || get().user?.email?.split('@')[0] || 'User',
        avatar_url: null,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
        date_format: 'YYYY-MM-DD',
        time_format: '24h',
        theme: 'dark',
        working_hours_start: '09:00',
        working_hours_end: '17:00',
        energy_pattern: 'morning',
        onboarding_completed: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const { error: insErr } = await supabase.from('profiles').insert(defaultProfile);
      if (insErr) {
        console.error('Error inserting default profile:', insErr.message);
      }
      set({ profile: defaultProfile });
      return defaultProfile;
    } catch (err: any) {
      console.error('Profile fetch exception:', err);
      return null;
    }
  },

  initializeAuth: async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (session?.user) {
        set({ user: session.user, session });
        await get().fetchProfile(session.user.id);
      } else {
        set({ user: null, session: null, profile: null });
      }

      // Listen for auth changes
      supabase.auth.onAuthStateChange(async (_event: string, newSession: Session | null) => {
        if (newSession?.user) {
          set({ user: newSession.user, session: newSession });
          await get().fetchProfile(newSession.user.id);
        } else {
          set({ user: null, session: null, profile: null });
        }
      });
    } catch (err) {
      console.error('Auth initialization failed:', err);
    } finally {
      set({ isLoading: false, isInitialized: true });
    }
  },

  signIn: async (email: string, password: string) => {
    set({ isLoading: true, error: null });
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        set({ error: error.message, isLoading: false });
        return { success: false, error: error.message };
      }

      if (data.user && data.session) {
        set({ user: data.user, session: data.session });
        await get().fetchProfile(data.user.id);
      }

      set({ isLoading: false });
      return { success: true };
    } catch (err: any) {
      const msg = err.message || 'An unexpected error occurred during sign in.';
      set({ error: msg, isLoading: false });
      return { success: false, error: msg };
    }
  },

  signUp: async (email: string, password: string, displayName?: string) => {
    set({ isLoading: true, error: null });
    try {
      const name = displayName?.trim() || email.split('@')[0];
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            display_name: name,
          },
        },
      });

      if (error) {
        set({ error: error.message, isLoading: false });
        return { success: false, error: error.message };
      }

      if (data.user) {
        set({ user: data.user, session: data.session });
        if (data.user.id) {
          await get().fetchProfile(data.user.id);
        }
      }

      set({ isLoading: false });
      return { success: true };
    } catch (err: any) {
      const msg = err.message || 'An unexpected error occurred during registration.';
      set({ error: msg, isLoading: false });
      return { success: false, error: msg };
    }
  },

  signOut: async () => {
    set({ isLoading: true });
    try {
      await supabase.auth.signOut();
      set({ user: null, session: null, profile: null, isLoading: false });
    } catch (err) {
      console.error('Sign out error:', err);
      set({ user: null, session: null, profile: null, isLoading: false });
    }
  },

  resetPassword: async (email: string) => {
    set({ isLoading: true, error: null });
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
      set({ isLoading: false });
      if (error) {
        return { success: false, error: error.message };
      }
      return { success: true };
    } catch (err: any) {
      set({ isLoading: false, error: err.message });
      return { success: false, error: err.message };
    }
  },

  updatePassword: async (newPassword: string) => {
    set({ isLoading: true, error: null });
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      set({ isLoading: false });
      if (error) {
        return { success: false, error: error.message };
      }
      return { success: true };
    } catch (err: any) {
      set({ isLoading: false, error: err.message });
      return { success: false, error: err.message };
    }
  },

  updateProfile: async (updates: Partial<DatabaseProfile>) => {
    const currentProfile = get().profile;
    const currentUser = get().user;
    if (!currentUser || !currentProfile) return { success: false, error: 'No authenticated user' };

    const updatedProfile = {
      ...currentProfile,
      ...updates,
      updated_at: new Date().toISOString(),
    };

    set({ profile: updatedProfile });

    try {
      const { error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', currentUser.id);

      if (error) {
        console.error('Profile update failed on server:', error.message);
        return { success: false, error: error.message };
      }

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  deleteAccount: async () => {
    const currentUser = get().user;
    if (!currentUser) return { success: false, error: 'Not authenticated' };

    set({ isLoading: true });
    try {
      // Delete user profile (cascades to all user tables via foreign key)
      const { error } = await supabase.from('profiles').delete().eq('id', currentUser.id);
      if (error) console.error('Error deleting profile:', error.message);
      await get().signOut();
      return { success: true };
    } catch (err: any) {
      set({ isLoading: false });
      return { success: false, error: err.message };
    }
  },
}));
