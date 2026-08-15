import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageShell } from '../components/layout/PageShell';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { User, Palette, Database, Info, Check } from 'lucide-react';

import { useAppStore } from '../stores/useAppStore';
import { useTaskStore } from '../stores/useTaskStore';
import { useHabitStore } from '../stores/useHabitStore';
import { useGoalStore } from '../stores/useGoalStore';
import { usePlannerStore } from '../stores/usePlannerStore';
import { useFocusStore } from '../stores/useFocusStore';
import { cn } from '../lib/utils';

export default function Settings() {
  const navigate = useNavigate();
  const { settings, setTheme, userProfile, updateProfile, resetOnboarding } = useAppStore();
  
  const [name, setName] = useState(userProfile.name);
  const [startHour, setStartHour] = useState(userProfile.workingHoursStart);
  const [endHour, setEndHour] = useState(userProfile.workingHoursEnd);
  const [energy, setEnergy] = useState(userProfile.energyPattern);
  const [isProfileSaved, setIsProfileSaved] = useState(false);

  const [isResetDemoOpen, setIsResetDemoOpen] = useState(false);
  const [isRestartOnboardingOpen, setIsRestartOnboardingOpen] = useState(false);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      name,
      workingHoursStart: startHour,
      workingHoursEnd: endHour,
      energyPattern: energy as any
    });
    setIsProfileSaved(true);
    setTimeout(() => setIsProfileSaved(false), 3000);
  };

  const handleResetDemo = () => {
    useTaskStore.getState().resetToDemo();
    useHabitStore.getState().resetToDemo();
    useGoalStore.getState().resetToDemo();
    usePlannerStore.getState().resetToDemo();
    useFocusStore.getState().resetToDemo();
    window.location.reload();
  };

  const handleRestartOnboarding = () => {
    resetOnboarding();
    navigate('/onboarding');
  };

  const handleExportData = () => {
    const data = {
      app: localStorage.getItem('dayflow-app'),
      tasks: localStorage.getItem('dayflow-tasks'),
      habits: localStorage.getItem('dayflow-habits'),
      goals: localStorage.getItem('dayflow-goals'),
      planner: localStorage.getItem('dayflow-planner'),
      focus: localStorage.getItem('dayflow-focus'),
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dayflow-export-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        if (data.app && data.tasks && data.habits) {
          localStorage.setItem('dayflow-app', data.app);
          localStorage.setItem('dayflow-tasks', data.tasks);
          localStorage.setItem('dayflow-habits', data.habits);
          if (data.goals) localStorage.setItem('dayflow-goals', data.goals);
          if (data.planner) localStorage.setItem('dayflow-planner', data.planner);
          if (data.focus) localStorage.setItem('dayflow-focus', data.focus);
          
          alert('Data imported successfully! App will now reload.');
          window.location.reload();
        } else {
          alert('Invalid file format. Missing required data stores.');
        }
      } catch (err) {
        alert('Error parsing file. Please ensure it is a valid JSON export from DayFlow.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <PageShell
      title="Settings"
      subtitle="Manage profile, preferences, and data backups"
      maxWidth="default"
    >
      <div className="space-y-6 max-w-3xl">
        
        {/* Profile Card */}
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

        {/* Appearance Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Palette size={15} className="text-indigo-400" />
              Appearance & Theme
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-[var(--text-primary)]">Theme</p>
                <p className="text-xs text-[var(--text-tertiary)]">Select your preferred color theme</p>
              </div>
              
              <div className="flex gap-1 p-0.5 bg-[var(--surface-raised)] rounded-[var(--radius)] border border-[var(--border)]">
                {['light', 'dark', 'system'].map(t => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setTheme(t as any);
                      if (t === 'light') {
                        document.documentElement.classList.remove('dark');
                        document.documentElement.classList.add('light');
                      } else if (t === 'dark') {
                        document.documentElement.classList.add('dark');
                        document.documentElement.classList.remove('light');
                      }
                    }}
                    className={cn(
                      'px-3.5 py-1.5 text-xs rounded-[var(--radius-sm)] transition-all capitalize font-medium', 
                      settings.theme === t 
                        ? 'bg-[var(--surface)] text-[var(--text-primary)] shadow-xs' 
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

        {/* Data & Backup Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database size={15} className="text-emerald-400" />
              Data & System
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="divide-y divide-[var(--border)]">
              
              <div className="flex items-center justify-between py-3.5 first:pt-0">
                <div>
                  <p className="text-sm font-medium text-[var(--text-primary)]">Export Backup</p>
                  <p className="text-xs text-[var(--text-tertiary)]">Download a JSON snapshot of all your tasks, habits, and focus history.</p>
                </div>
                <Button variant="secondary" size="sm" onClick={handleExportData}>
                  Export JSON
                </Button>
              </div>
              
              <div className="flex items-center justify-between py-3.5">
                <div>
                  <p className="text-sm font-medium text-[var(--text-primary)]">Import Backup</p>
                  <p className="text-xs text-[var(--text-tertiary)]">Restore DayFlow data from a previous JSON export file.</p>
                </div>
                <div className="relative">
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
              
              <div className="flex items-center justify-between py-3.5">
                <div>
                  <p className="text-sm font-medium text-[var(--text-primary)]">Reset to Demo Data</p>
                  <p className="text-xs text-[var(--text-tertiary)]">Populate the app with realistic seeded sample tasks and habits.</p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => setIsResetDemoOpen(true)}>
                  Load Demo Data
                </Button>
              </div>
              
              <div className="flex items-center justify-between py-3.5 last:pb-0">
                <div>
                  <p className="text-sm font-medium text-[var(--text-primary)]">Restart Onboarding</p>
                  <p className="text-xs text-[var(--text-tertiary)]">Revisit the initial setup wizard to reconfigure goals and preferences.</p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => setIsRestartOnboardingOpen(true)}>
                  Restart Setup
                </Button>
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
              <p className="font-semibold text-[var(--text-primary)]">DayFlow OS · Version 2.0</p>
              <p className="text-[var(--text-tertiary)]">Local-first productivity operating system. All your data stays in your browser.</p>
            </div>
          </div>
        </Card>
        
      </div>

      <ConfirmDialog
        isOpen={isResetDemoOpen}
        onClose={() => setIsResetDemoOpen(false)}
        onConfirm={handleResetDemo}
        title="Load Demo Data"
        message="This will overwrite all your current data with sample data. Are you sure you want to proceed?"
      />

      <ConfirmDialog
        isOpen={isRestartOnboardingOpen}
        onClose={() => setIsRestartOnboardingOpen(false)}
        onConfirm={handleRestartOnboarding}
        title="Restart Onboarding"
        message="This will take you back to the initial setup screen. Your current data will be preserved."
      />
    </PageShell>
  );
}
