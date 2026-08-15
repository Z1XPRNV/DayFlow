import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { nanoid } from 'nanoid';
import { useAppStore } from '../stores/useAppStore';
import { useHabitStore } from '../stores/useHabitStore';
import { useGoalStore } from '../stores/useGoalStore';
import { cn } from '../lib/utils';
import { Sparkles } from 'lucide-react';

const ENERGY_PATTERNS = [
  { value: 'morning' as const, label: 'Morning Lark', desc: 'Most productive before noon' },
  { value: 'afternoon' as const, label: 'Afternoon Peak', desc: 'Hit my stride after lunch' },
  { value: 'evening' as const, label: 'Evening Flow', desc: 'Best work after 5 PM' },
  { value: 'night' as const, label: 'Night Owl', desc: 'Come alive at night' },
];

const SUGGESTED_HABITS = [
  'Morning meditation', 'Exercise', 'Read 30 minutes', 'Drink 8 glasses of water',
  'Journal', 'Practice a language', 'No social media before noon', 'Walk 10,000 steps',
  'Learn something new', 'Gratitude practice', 'Healthy breakfast', 'Sleep by 11 PM',
];

const HABIT_ICONS = ['Zap', 'Activity', 'BookOpen', 'Droplets', 'Sun', 'Heart', 'Feather', 'Target'];
const HABIT_COLORS = ['#7c6df8', '#34d399', '#60a5fa', '#f59e0b', '#ec4899', '#8b5cf6'];

export default function Onboarding() {
  const navigate = useNavigate();
  const { updateProfile, completeOnboarding } = useAppStore();
  const habitStore = useHabitStore();
  const goalStore = useGoalStore();

  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [primaryGoal, setPrimaryGoal] = useState('');
  const [workStart, setWorkStart] = useState('09:00');
  const [workEnd, setWorkEnd] = useState('17:00');
  const [energyPattern, setEnergyPattern] = useState<'morning' | 'afternoon' | 'evening' | 'night'>('morning');
  const [selectedHabits, setSelectedHabits] = useState<string[]>([]);

  const totalSteps = 5;

  const handleSkip = () => {
    updateProfile({
      name: 'Kristoffer',
      primaryGoal: 'Build better habits and stay in flow',
      workingHoursStart: '09:00',
      workingHoursEnd: '17:30',
      energyPattern: 'morning',
      habitsToBuild: [],
    });
    completeOnboarding();
    navigate('/');
  };

  const handleComplete = () => {
    updateProfile({
      name: name.trim() || 'Kristoffer',
      primaryGoal: primaryGoal.trim() || 'Build better habits and stay in flow',
      workingHoursStart: workStart,
      workingHoursEnd: workEnd,
      energyPattern,
      habitsToBuild: selectedHabits,
    });

    // Create ONLY the habits selected by the user
    if (selectedHabits.length > 0) {
      selectedHabits.forEach((habitTitle, idx) => {
        habitStore.addHabit({
          id: nanoid(8),
          name: habitTitle,
          icon: HABIT_ICONS[idx % HABIT_ICONS.length],
          color: HABIT_COLORS[idx % HABIT_COLORS.length],
          frequency: 'daily',
          targetDays: [0, 1, 2, 3, 4, 5, 6],
          createdAt: new Date().toISOString(),
        });
      });
    }

    // Create ONLY the goal entered by the user
    if (primaryGoal.trim()) {
      goalStore.addGoal({
        id: nanoid(8),
        title: primaryGoal.trim(),
        description: 'Primary objective set during onboarding',
        category: 'personal',
        targetDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        status: 'active',
        milestones: [
          { id: nanoid(6), title: 'Define first key milestone', completed: false, completedAt: null },
          { id: nanoid(6), title: 'Establish daily execution cadence', completed: false, completedAt: null },
        ],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }

    completeOnboarding();
    navigate('/');
  };

  const next = () => {
    if (step < totalSteps - 1) setStep(step + 1);
    else handleComplete();
  };
  
  const prev = () => setStep(Math.max(0, step - 1));

  const toggleHabit = (habit: string) => {
    setSelectedHabits(prev =>
      prev.includes(habit) ? prev.filter(h => h !== habit) : [...prev, habit]
    );
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] flex flex-col items-center justify-center px-6 py-12 relative">
      
      <div className="absolute top-8 left-8 flex items-center gap-2">
        <Sparkles size={16} className="text-[var(--accent)]" />
        <span className="font-bold text-sm text-[var(--text-primary)]">DayFlow</span>
      </div>

      <div className="absolute top-8 right-8">
        <button
          onClick={handleSkip}
          className="text-xs font-medium text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors"
        >
          Skip setup
        </button>
      </div>

      <div className="w-full max-w-lg flex flex-col">
        
        <div className="flex gap-1.5 mb-10">
          {Array.from({ length: totalSteps }).map((_, i) => (
            <div
              key={i}
              className={cn(
                "h-1 flex-1 rounded-full transition-all duration-300",
                i === step ? "bg-[var(--accent)]" : i < step ? "bg-[var(--accent)]/50" : "bg-[var(--border-strong)]"
              )}
            />
          ))}
        </div>

        <div key={step} className="animate-in fade-in slide-in-from-bottom-2 duration-300">
          
          {step === 0 && (
            <div className="space-y-8">
              <h1 className="text-3xl font-semibold text-[var(--text-primary)] tracking-tight">
                Welcome to DayFlow. What should we call you?
              </h1>
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Your name"
                autoFocus
                className="bg-transparent border-0 border-b border-[var(--border-strong)] focus:border-[var(--accent)] text-2xl font-medium outline-none py-2 w-full text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)]"
              />
            </div>
          )}

          {step === 1 && (
            <div className="space-y-8">
              <h1 className="text-3xl font-semibold text-[var(--text-primary)] tracking-tight">
                What is your primary focus?
              </h1>
              <input
                type="text"
                value={primaryGoal}
                onChange={e => setPrimaryGoal(e.target.value)}
                placeholder="e.g. Build habits & ship projects"
                autoFocus
                className="bg-transparent border-0 border-b border-[var(--border-strong)] focus:border-[var(--accent)] text-2xl font-medium outline-none py-2 w-full text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)]"
              />
            </div>
          )}

          {step === 2 && (
            <div className="space-y-8">
              <h1 className="text-3xl font-semibold text-[var(--text-primary)] tracking-tight">
                When do you typically work?
              </h1>
              <div className="flex items-center gap-4">
                <input
                  type="time"
                  value={workStart}
                  onChange={e => setWorkStart(e.target.value)}
                  className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius)] text-lg font-medium text-[var(--text-primary)] px-3 py-2 outline-none focus:border-[var(--accent)]"
                />
                <span className="text-sm font-medium text-[var(--text-tertiary)]">to</span>
                <input
                  type="time"
                  value={workEnd}
                  onChange={e => setWorkEnd(e.target.value)}
                  className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius)] text-lg font-medium text-[var(--text-primary)] px-3 py-2 outline-none focus:border-[var(--accent)]"
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-8">
              <h1 className="text-3xl font-semibold text-[var(--text-primary)] tracking-tight">
                When are you most focused?
              </h1>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {ENERGY_PATTERNS.map(pattern => (
                  <div
                    key={pattern.value}
                    onClick={() => setEnergyPattern(pattern.value)}
                    className={cn(
                      "px-4 py-3 rounded-[var(--radius-lg)] border bg-[var(--surface)] cursor-pointer transition-colors",
                      energyPattern === pattern.value
                        ? "border-[var(--accent)] bg-[var(--accent-dim)]"
                        : "border-[var(--border)] hover:border-[var(--border-strong)]"
                    )}
                  >
                    <div className="text-sm font-medium text-[var(--text-primary)]">{pattern.label}</div>
                    <div className="text-xs text-[var(--text-tertiary)] mt-1">{pattern.desc}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-8">
              <h1 className="text-3xl font-semibold text-[var(--text-primary)] tracking-tight">
                Select habits you want to build
              </h1>
              <div className="flex flex-wrap gap-2">
                {SUGGESTED_HABITS.map(habit => (
                  <button
                    key={habit}
                    onClick={() => toggleHabit(habit)}
                    className={cn(
                      "px-4 py-2.5 rounded-[var(--radius-lg)] border text-sm transition-colors",
                      selectedHabits.includes(habit)
                        ? "border-[var(--accent)] bg-[var(--accent-dim)] text-[var(--accent)] font-medium"
                        : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                    )}
                  >
                    {habit}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-12 flex items-center gap-3">
            <button
              onClick={next}
              className="bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white h-10 px-6 rounded-[var(--radius)] text-sm font-medium transition-colors"
            >
              {step === totalSteps - 1 ? 'Launch DayFlow' : 'Continue'}
            </button>
            {step > 0 && (
              <button
                onClick={prev}
                className="h-10 px-4 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors rounded-[var(--radius)] hover:bg-[var(--surface-raised)]"
              >
                Back
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
