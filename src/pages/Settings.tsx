import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageShell } from '../components/layout/PageShell';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { User, Palette, Database, Info, Check, Sparkles, Trash2, ArrowUpRight, Shield, LogOut, KeyRound } from 'lucide-react';

import { useAppStore } from '../stores/useAppStore';
import { useAuthStore } from '../stores/useAuthStore';
import { useTaskStore } from '../stores/useTaskStore';
import { useHabitStore } from '../stores/useHabitStore';
import { useGoalStore } from '../stores/useGoalStore';
import { usePlannerStore } from '../stores/usePlannerStore';
import { useFocusStore } from '../stores/useFocusStore';
import { cn } from '../lib/utils';

export default function Settings() {
  const navigate = useNavigate();
  const { settings, setTheme } = useAppStore();
  const { user, profile, updateProfile, signOut, updatePassword, deleteAccount } = useAuthStore();
  
  const [name, setName] = useState(profile?.display_name || user?.user_metadata?.display_name || '');
  const [startHour, setStartHour] = useState(profile?.working_hours_start || '09:00');
  const [endHour, setEndHour] = useState(profile?.working_hours_end || '17:00');
  const [energy, setEnergy] = useState(profile?.energy_pattern || 'morning');
  const [isProfileSaved, setIsProfileSaved] = useState(false);

  // Change Password state
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordMsg, setPasswordMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  // Modals state
  const [isLoadDemoOpen, setIsLoadDemoOpen] = useState(false);
  const [isResetAllOpen, setIsResetAllOpen] = useState(false);
  const [isRestartOnboardingOpen, setIsRestartOnboardingOpen] = useState(false);
  const [isLogoutOpen, setIsLogoutOpen] = useState(false);
  const [isDeleteAccountOpen, setIsDeleteAccountOpen] = useState(false);

  useEffect(() => {
    if (profile) {
      setName(profile.display_name || '');
      setStartHour(profile.working_hours_start || '09:00');
      setEndHour(profile.working_hours_end || '17:00');
      setEnergy(profile.energy_pattern || 'morning');
    }
  }, [profile]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfile({
      display_name: name.trim(),
      working_hours_start: startHour,
      working_hours_end: endHour,
      energy_pattern: energy,
    });
    setIsProfileSaved(true);
    setTimeout(() => setIsProfileSaved(false), 3000);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMsg(null);

    if (newPassword.length < 6) {
      setPasswordMsg({ type: 'error', text: 'Password must be at least 6 characters.' });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordMsg({ type: 'error', text: 'Passwords do not match.' });
      return;
    }

    setIsChangingPassword(true);
    const res = await updatePassword(newPassword);
    setIsChangingPassword(false);

    if (res.success) {
      setPasswordMsg({ type: 'success', text: 'Password updated successfully!' });
      setNewPassword('');
      setConfirmNewPassword('');
      setTimeout(() => setPasswordMsg(null), 4000);
    } else {
      setPasswordMsg({ type: 'error', text: res.error || 'Failed to update password.' });
    }
  };

  const handleLoadDemoData = async () => {
    await Promise.all([
      useTaskStore.getState().resetToDemo(),
      useHabitStore.getState().resetToDemo(),
      useGoalStore.getState().resetToDemo(),
      usePlannerStore.getState().resetToDemo(),
      useFocusStore.getState().resetToDemo(),
    ]);
    navigate('/');
  };

  const handleResetAllData = async () => {
    await Promise.all([
      useTaskStore.getState().resetAllData(),
      useHabitStore.getState().resetAllData(),
      useGoalStore.getState().resetAllData(),
      usePlannerStore.getState().resetAllData(),
      useFocusStore.getState().resetAllData(),
    ]);
    await updateProfile({ onboarding_completed: false });
    navigate('/onboarding');
  };

  const handleRestartOnboarding = async () => {
    await updateProfile({ onboarding_completed: false });
    navigate('/onboarding');
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const handleDeleteAccount = async () => {
    await deleteAccount();
    navigate('/login');
  };

  const handleExportData = () => {
    const tasks = useTaskStore.getState().tasks;
    const habits = useHabitStore.getState().habits;
    const completions = useHabitStore.getState().completions;
    const goals = useGoalStore.getState().goals;
    const timeBlocks = usePlannerStore.getState().timeBlocks;
    const sessions = useFocusStore.getState().sessions;

    const data = {
      version: '2.0',
      exportedAt: new Date().toISOString(),
      user: {
        email: user?.email,
        name: profile?.display_name,
      },
      tasks,
      habits,
      completions,
      goals,
      timeBlocks,
      sessions,
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dayflow-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        if (data.tasks && Array.isArray(data.tasks)) {
          // Import tasks
          for (const t of data.tasks) {
            await useTaskStore.getState().addTask(t);
          }
        }
        if (data.habits && Array.isArray(data.habits)) {
          for (const h of data.habits) {
            await useHabitStore.getState().addHabit(h);
          }
        }
        if (data.goals && Array.isArray(data.goals)) {
          for (const g of data.goals) {
            await useGoalStore.getState().addGoal(g);
          }
        }
        if (data.timeBlocks && Array.isArray(data.timeBlocks)) {
          for (const b of data.timeBlocks) {
            await usePlannerStore.getState().addTimeBlock(b);
          }
        }
        alert('Data imported successfully into your account!');
        navigate('/');
      } catch {
        alert('Invalid JSON file format. Please ensure it is a valid DayFlow export file.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <PageShell
      title="Settings"
      subtitle="Manage profile, account security, visual appearance, and workspace data"
      maxWidth="default"
    >
      <div className="space-y-6 max-w-4xl">
        
        {/* Personal Profile Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User size={15} className="text-[var(--accent)]" />
              Personal Profile
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <Input
                label="Display Name"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="What should DayFlow call you?"
              />
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Working Hours Start"
                  type="time"
                  value={startHour}
                  onChange={e => setStartHour(e.target.value)}
                />
                <Input
                  label="Working Hours End"
                  type="time"
                  value={endHour}
                  onChange={e => setEndHour(e.target.value)}
                />
              </div>
              
              <Select
                label="Peak Energy Period"
                value={energy}
                onChange={e => setEnergy(e.target.value as any)}
                options={[
                  { value: 'morning', label: 'Morning (Early Bird)' },
                  { value: 'afternoon', label: 'Afternoon Peak' },
                  { value: 'evening', label: 'Evening Flow' },
                  { value: 'night', label: 'Night Owl' },
                ]}
              />
              
              <div className="flex justify-end items-center gap-3 pt-2">
                {isProfileSaved && (
                  <span className="text-xs text-[var(--success)] font-medium flex items-center gap-1">
                    <Check size={13} /> Saved successfully
                  </span>
                )}
                <Button type="submit" size="sm">Save Profile</Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Account & Security Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield size={15} className="text-blue-400" />
              Account & Security
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-2 border-b border-[var(--border)]">
              <div className="min-w-0 flex-1">
                <p className="text-xs text-[var(--text-tertiary)] uppercase font-semibold tracking-wider">Email Address</p>
                <p className="text-sm font-medium text-[var(--text-primary)] mt-0.5 truncate">{user?.email || 'Logged in user'}</p>
              </div>
              <div className="flex justify-end sm:justify-start shrink-0">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setIsLogoutOpen(true)}
                  icon={<LogOut size={13} />}
                >
                  Sign Out
                </Button>
              </div>
            </div>

            {/* Change Password Form */}
            <div>
              <p className="text-sm font-medium text-[var(--text-primary)] flex items-center gap-1.5 mb-3">
                <KeyRound size={14} className="text-[var(--text-secondary)]" /> Change Password
              </p>
              <form onSubmit={handleChangePassword} className="space-y-3">
                {passwordMsg && (
                  <div className={cn(
                    "p-2.5 rounded-[var(--radius)] text-xs font-medium",
                    passwordMsg.type === 'success' ? "bg-[var(--success-dim)] text-[var(--success)]" : "bg-[var(--danger-dim)] text-[var(--danger)]"
                  )}>
                    {passwordMsg.text}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="password"
                    placeholder="New password (min 6 chars)"
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    className="bg-[var(--surface-raised)] border border-[var(--border)] rounded-[var(--radius)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                  <input
                    type="password"
                    placeholder="Confirm new password"
                    value={confirmNewPassword}
                    onChange={e => setConfirmNewPassword(e.target.value)}
                    className="bg-[var(--surface-raised)] border border-[var(--border)] rounded-[var(--radius)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div className="flex justify-end">
                  <Button type="submit" size="sm" variant="secondary" disabled={isChangingPassword || !newPassword}>
                    {isChangingPassword ? 'Updating...' : 'Update Password'}
                  </Button>
                </div>
              </form>
            </div>
          </CardContent>
        </Card>

        {/* Appearance & Theme Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Palette size={15} className="text-indigo-400" />
              Appearance & Theme
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-[var(--text-primary)]">Color Theme</p>
                <p className="text-xs text-[var(--text-tertiary)] mt-0.5">Switch between dark, light, or automatic system appearance.</p>
              </div>
              
              <div className="flex gap-1 p-0.5 bg-[var(--surface-raised)] rounded-[var(--radius)] border border-[var(--border)] self-start sm:self-auto shrink-0">
                {['dark', 'light', 'system'].map(t => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTheme(t as any)}
                    className={cn(
                      'px-3.5 py-1.5 text-xs rounded-[var(--radius-sm)] transition-all capitalize font-medium', 
                      settings.theme === t 
                        ? 'bg-[var(--surface)] text-[var(--text-primary)] shadow-xs border border-[var(--border)]' 
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    )}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Data & System: Backup */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database size={15} className="text-emerald-400" />
              Backup & Restore
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="divide-y divide-[var(--border)]">
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5 first:pt-0">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[var(--text-primary)]">Export Account Backup</p>
                  <p className="text-xs text-[var(--text-tertiary)] mt-0.5">Download a complete JSON snapshot of your private tasks, habits, goals, schedules, and focus history.</p>
                </div>
                <div className="flex justify-end sm:justify-start shrink-0">
                  <Button variant="secondary" size="sm" onClick={handleExportData} icon={<ArrowUpRight size={13} />}>
                    Export JSON
                  </Button>
                </div>
              </div>
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5 last:pb-0">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[var(--text-primary)]">Import Backup</p>
                  <p className="text-xs text-[var(--text-tertiary)] mt-0.5">Restore DayFlow data from a previous JSON backup snapshot into your current account.</p>
                </div>
                <div className="relative shrink-0 flex justify-end sm:justify-start">
                  <input 
                    type="file" 
                    accept=".json" 
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" 
                    onChange={handleImportData} 
                  />
                  <Button variant="secondary" size="sm">
                    Import JSON
                  </Button>
                </div>
              </div>

            </div>
          </CardContent>
        </Card>

        {/* Sample Data Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles size={15} className="text-amber-400" />
              Sample Data
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-[var(--text-primary)]">Load Demo Workspace</p>
                <p className="text-xs text-[var(--text-tertiary)] mt-0.5">Populate DayFlow with realistic sample tasks, habits, goals, schedules, and focus sessions to explore all features.</p>
              </div>
              <div className="flex justify-end sm:justify-start shrink-0">
                <Button variant="secondary" size="sm" onClick={() => setIsLoadDemoOpen(true)}>
                  Load Demo Data
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Data Management & Danger Zone */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trash2 size={15} className="text-[var(--danger)]" />
              Data Management & Danger Zone
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="divide-y divide-[var(--border)]">
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5 first:pt-0">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[var(--text-primary)]">Restart Onboarding</p>
                  <p className="text-xs text-[var(--text-tertiary)] mt-0.5">Revisit the initial setup wizard to reconfigure your working hours and preferences without losing existing data.</p>
                </div>
                <div className="flex justify-end sm:justify-start shrink-0">
                  <Button variant="secondary" size="sm" onClick={() => setIsRestartOnboardingOpen(true)}>
                    Restart Setup
                  </Button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[var(--danger)]">Reset All Data</p>
                  <p className="text-xs text-[var(--text-tertiary)] mt-0.5">Permanently erase all your tasks, habits, goals, calendar blocks, and focus sessions from this account.</p>
                </div>
                <div className="flex justify-end sm:justify-start shrink-0">
                  <Button variant="danger" size="sm" onClick={() => setIsResetAllOpen(true)}>
                    Reset All Data
                  </Button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5 last:pb-0">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[var(--danger)]">Delete Account</p>
                  <p className="text-xs text-[var(--text-tertiary)] mt-0.5">Permanently delete your user profile and all associated private workspace data.</p>
                </div>
                <div className="flex justify-end sm:justify-start shrink-0">
                  <Button variant="danger" size="sm" onClick={() => setIsDeleteAccountOpen(true)}>
                    Delete Account
                  </Button>
                </div>
              </div>

            </div>
          </CardContent>
        </Card>

        {/* About Card */}
        <Card variant="subtle">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-[var(--surface-raised)] flex items-center justify-center text-[var(--accent)] shrink-0">
              <Info size={16} />
            </div>
            <div className="text-xs text-[var(--text-secondary)]">
              <p className="font-semibold text-[var(--text-primary)]">DayFlow Production OS · Version 2.0</p>
              <p className="text-[var(--text-tertiary)] mt-0.5">Multi-user personal productivity system with PostgreSQL Row Level Security. All records are strictly encrypted and isolated to your authenticated account.</p>
            </div>
          </div>
        </Card>
        
      </div>

      {/* Confirmation Modals */}
      <ConfirmDialog
        isOpen={isLoadDemoOpen}
        onClose={() => setIsLoadDemoOpen(false)}
        onConfirm={handleLoadDemoData}
        title="Load demo data?"
        message="This will add realistic sample tasks, habits, goals, schedules, and focus sessions to your DayFlow workspace."
        confirmLabel="Load Demo Data"
        variant="info"
      />

      <ConfirmDialog
        isOpen={isResetAllOpen}
        onClose={() => setIsResetAllOpen(false)}
        onConfirm={handleResetAllData}
        title="Reset all data?"
        message="This will permanently remove your tasks, habits, goals, schedules, and focus history from your account. This action cannot be undone."
        confirmLabel="Reset All Data"
        variant="danger"
      />

      <ConfirmDialog
        isOpen={isRestartOnboardingOpen}
        onClose={() => setIsRestartOnboardingOpen(false)}
        onConfirm={handleRestartOnboarding}
        title="Restart Onboarding"
        message="This will take you back to the initial setup screen. Your existing tasks and habits will be preserved."
        confirmLabel="Restart Setup"
        variant="info"
      />

      <ConfirmDialog
        isOpen={isLogoutOpen}
        onClose={() => setIsLogoutOpen(false)}
        onConfirm={handleLogout}
        title="Sign Out"
        message="Are you sure you want to sign out of DayFlow on this device?"
        confirmLabel="Sign Out"
        variant="warning"
      />

      <ConfirmDialog
        isOpen={isDeleteAccountOpen}
        onClose={() => setIsDeleteAccountOpen(false)}
        onConfirm={handleDeleteAccount}
        title="Delete Account Permanently?"
        message="This will permanently delete your user profile and all associated tasks, habits, goals, and focus history. This action cannot be undone."
        confirmLabel="Delete Account"
        variant="danger"
      />
    </PageShell>
  );
}
