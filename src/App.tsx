import { Routes, Route } from 'react-router-dom';
import { useEffect } from 'react';
import { Analytics as VercelAnalytics } from '@vercel/analytics/react';
import { useAppStore } from './stores/useAppStore';
import { useAuthStore } from './stores/useAuthStore';
import { useTaskStore } from './stores/useTaskStore';
import { useHabitStore } from './stores/useHabitStore';
import { useGoalStore } from './stores/useGoalStore';
import { usePlannerStore } from './stores/usePlannerStore';
import { useFocusStore } from './stores/useFocusStore';

import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { MobileNav } from './components/layout/MobileNav';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { ErrorBoundary } from './components/ErrorBoundary';

// Auth Pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';

// Main Pages
import Onboarding from './pages/Onboarding';
import Dashboard from './pages/Dashboard';
import Tasks from './pages/Tasks';
import Habits from './pages/Habits';
import Goals from './pages/Goals';
import Planner from './pages/Planner';
import Focus from './pages/Focus';
import Analytics from './pages/Analytics';
import Settings from './pages/Settings';

// Legal & Support Pages
import PrivacyPolicy from './pages/legal/PrivacyPolicy';
import TermsOfService from './pages/legal/TermsOfService';
import Support from './pages/legal/Support';
import AccountDeletion from './pages/legal/AccountDeletion';
import NotFound from './pages/NotFound';

function AppLayout() {
  return (
    <div className="app-layout">
      <Sidebar />
      <div className="app-main">
        <TopBar />
        <main className="app-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/tasks" element={<Tasks />} />
            <Route path="/habits" element={<Habits />} />
            <Route path="/goals" element={<Goals />} />
            <Route path="/planner" element={<Planner />} />
            <Route path="/focus" element={<Focus />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
      </div>
      <MobileNav />
    </div>
  );
}

export default function App() {
  const { settings, applyTheme } = useAppStore();
  const { user, initializeAuth } = useAuthStore();

  // Initialize auth listener
  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  // When authenticated user changes, fetch their private data from Supabase, or clear on logout
  useEffect(() => {
    if (user) {
      useTaskStore.getState().fetchTasks();
      useHabitStore.getState().fetchHabits();
      useGoalStore.getState().fetchGoals();
      usePlannerStore.getState().fetchTimeBlocks();
      useFocusStore.getState().fetchSessions();
    } else {
      useTaskStore.setState({ tasks: [] });
      useHabitStore.setState({ habits: [], completions: [] });
      useGoalStore.setState({ goals: [] });
      usePlannerStore.setState({ timeBlocks: [] });
      useFocusStore.setState({ sessions: [] });
    }
  }, [user]);

  // Apply theme
  useEffect(() => {
    applyTheme();
  }, [settings.theme, applyTheme]);

  // Listen for system theme changes
  useEffect(() => {
    if (settings.theme !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => applyTheme();
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [settings.theme, applyTheme]);

  return (
    <ErrorBoundary>
      <Routes>
        {/* Public Authentication Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        {/* Public Legal & Support Routes */}
        <Route path="/privacy" element={<PrivacyPolicy />} />
        <Route path="/terms" element={<TermsOfService />} />
        <Route path="/support" element={<Support />} />
        <Route path="/account-deletion" element={<AccountDeletion />} />

        {/* Protected Onboarding */}
        <Route
          path="/onboarding"
          element={
            <ProtectedRoute>
              <Onboarding />
            </ProtectedRoute>
          }
        />

        {/* Protected Application Layout */}
        <Route
          path="/*"
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        />
      </Routes>
      <VercelAnalytics />
    </ErrorBoundary>
  );
}
