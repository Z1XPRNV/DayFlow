import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';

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
    <div className="max-w-2xl mx-auto py-8 px-4 sm:px-6">
      <div className="mb-10">
        <h1 className="text-xl font-semibold text-[var(--text-primary)]">Settings</h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">Manage your preferences and data</p>
      </div>
      
      <div className="space-y-10">
        
        {/* Profile Section */}
        <section>
          <h2 className="text-xs font-semibold uppercase tracking-widest text-[var(--text-tertiary)] mb-4">
            PROFILE
          </h2>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <Input
              label="Your Name"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="What should we call you?"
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
              {isProfileSaved && <span className="text-xs text-[var(--success)] font-medium">Saved</span>}
              <Button type="submit" size="sm">Save Profile</Button>
            </div>
          </form>
        </section>

        {/* Appearance Section */}
        <section>
          <h2 className="text-xs font-semibold uppercase tracking-widest text-[var(--text-tertiary)] mb-4">
            APPEARANCE
          </h2>
          <div className="flex items-center justify-between py-3 border-b border-[var(--border)]">
            <div>
              <p className="text-sm font-medium text-[var(--text-primary)]">Theme</p>
              <p className="text-xs text-[var(--text-tertiary)]">Select your visual preference</p>
            </div>
            
            <div className="flex gap-1 p-0.5 bg-[var(--surface)] rounded-[var(--radius)] border border-[var(--border)]">
              {['light', 'dark', 'system'].map(t => (
                <button
                  key={t}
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
                    'px-3 py-1.5 text-xs rounded-[var(--radius-sm)] transition-colors capitalize', 
                    settings.theme === t 
                      ? 'bg-[var(--surface-raised)] text-[var(--text-primary)] font-medium' 
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Data Section */}
        <section>
          <h2 className="text-xs font-semibold uppercase tracking-widest text-[var(--text-tertiary)] mb-4">
            DATA & SYSTEM
          </h2>
          <div className="space-y-1 divide-y divide-[var(--border)] border-y border-[var(--border)]">
            
            <div className="flex items-center justify-between py-4">
              <div>
                <p className="text-sm font-medium text-[var(--text-primary)]">Export Backup</p>
                <p className="text-xs text-[var(--text-tertiary)]">Download a JSON snapshot of all your data.</p>
              </div>
              <Button variant="secondary" size="sm" onClick={handleExportData}>
                Export
              </Button>
            </div>
            
            <div className="flex items-center justify-between py-4">
              <div>
                <p className="text-sm font-medium text-[var(--text-primary)]">Import Backup</p>
                <p className="text-xs text-[var(--text-tertiary)]">Restore DayFlow data from a JSON file.</p>
              </div>
              <div className="relative">
                <input 
                  type="file" 
                  accept=".json" 
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" 
                  onChange={handleImportData} 
                />
                <Button variant="secondary" size="sm">
                  Import
                </Button>
              </div>
            </div>
            
            <div className="flex items-center justify-between py-4">
              <div>
                <p className="text-sm font-medium text-[var(--text-primary)]">Reset to Demo Data</p>
                <p className="text-xs text-[var(--text-tertiary)]">Replace current database with clean demo data.</p>
              </div>
              <Button variant="secondary" size="sm" onClick={() => setIsResetDemoOpen(true)}>
                Load Demo
              </Button>
            </div>
            
            <div className="flex items-center justify-between py-4">
              <div>
                <p className="text-sm font-medium text-[var(--text-primary)]">Restart Onboarding</p>
                <p className="text-xs text-[var(--text-tertiary)]">Run through the initial setup wizard again.</p>
              </div>
              <Button variant="secondary" size="sm" onClick={() => setIsRestartOnboardingOpen(true)}>
                Restart Setup
              </Button>
            </div>

          </div>
        </section>

        {/* About Section */}
        <section>
          <h2 className="text-xs font-semibold uppercase tracking-widest text-[var(--text-tertiary)] mb-4">
            ABOUT
          </h2>
          <div className="text-sm text-[var(--text-secondary)]">
            <p className="font-medium text-[var(--text-primary)] mb-1">DayFlow Version 1.0.0</p>
            <p>Local-first productivity OS.</p>
          </div>
        </section>
        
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
        message="This will take you back to the initial setup screen. Your data will not be deleted."
      />
    </div>
  );
}
