import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { UserProfile, AppSettings } from '../types';

interface AppState {
  userProfile: UserProfile;
  settings: AppSettings;
  updateProfile: (profile: Partial<UserProfile>) => void;
  updateSettings: (settings: Partial<AppSettings>) => void;
  setTheme: (theme: AppSettings['theme']) => void;
  completeOnboarding: () => void;
  resetOnboarding: () => void;
  applyTheme: () => void;
}

const defaultProfile: UserProfile = {
  name: '',
  primaryGoal: '',
  workingHoursStart: '09:00',
  workingHoursEnd: '17:00',
  energyPattern: 'morning',
  habitsToBuild: [],
};

const defaultSettings: AppSettings = {
  theme: 'system',
  onboardingCompleted: false,
  firstRunDate: new Date().toISOString(),
};

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      userProfile: defaultProfile,
      settings: defaultSettings,
      updateProfile: (profile) =>
        set((state) => ({
          userProfile: { ...state.userProfile, ...profile },
        })),
      updateSettings: (settings) =>
        set((state) => ({
          settings: { ...state.settings, ...settings },
        })),
      setTheme: (theme) =>
        set((state) => ({
          settings: { ...state.settings, theme },
        })),
      completeOnboarding: () =>
        set((state) => ({
          settings: { ...state.settings, onboardingCompleted: true },
        })),
      resetOnboarding: () =>
        set((state) => ({
          settings: { ...state.settings, onboardingCompleted: false },
        })),
      applyTheme: () => {
        const state = useAppStore.getState();
        const theme = state.settings.theme;
        const root = document.documentElement;
        if (theme === 'dark') {
          root.classList.add('dark');
        } else if (theme === 'light') {
          root.classList.remove('dark');
        } else {
          // system
          const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
          if (prefersDark) {
            root.classList.add('dark');
          } else {
            root.classList.remove('dark');
          }
        }
      },
    }),
    {
      name: 'dayflow-app',
    }
  )
);
