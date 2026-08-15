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
  theme: 'dark',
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
        set((state) => {
          const newSettings = { ...state.settings, theme };
          const root = document.documentElement;
          root.classList.remove('dark', 'light');
          if (theme === 'dark') {
            root.classList.add('dark');
          } else if (theme === 'light') {
            root.classList.add('light');
          } else {
            const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
            root.classList.add(prefersDark ? 'dark' : 'light');
          }
          return { settings: newSettings };
        }),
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
        root.classList.remove('dark', 'light');
        if (theme === 'dark') {
          root.classList.add('dark');
        } else if (theme === 'light') {
          root.classList.add('light');
        } else {
          // system
          const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
          root.classList.add(prefersDark ? 'dark' : 'light');
        }
      },
    }),
    {
      name: 'dayflow-app',
    }
  )
);
