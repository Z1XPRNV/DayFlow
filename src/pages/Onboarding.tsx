import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../stores/useAppStore';
import { useAuthStore } from '../stores/useAuthStore';
import { useHabitStore } from '../stores/useHabitStore';
import { useGoalStore } from '../stores/useGoalStore';
import { cn, generateUUID } from '../lib/utils';
import { Sparkles, ArrowRight, ArrowLeft } from 'lucide-react';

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
  const { updateProfile: updateLocalProfile, completeOnboarding } = useAppStore();
  const { user, profile: authProfile, updateProfile: updateAuthProfile } = useAuthStore();
  const habitStore = useHabitStore();
  const goalStore = useGoalStore();

  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [primaryGoal, setPrimaryGoal] = useState('');
  const [workStart, setWorkStart] = useState('09:00');
  const [workEnd, setWorkEnd] = useState('17:00');
  const [energyPattern, setEnergyPattern] = useState<'morning' | 'afternoon' | 'evening' | 'night'>('morning');
  const [selectedHabits, setSelectedHabits] = useState<string[]>([]);

  useEffect(() => {
    if (authProfile?.display_name) {
      setName(authProfile.display_name);
    } else if (user?.user_metadata?.display_name) {
      setName(user.user_metadata.display_name);
    }
    if (authProfile?.working_hours_start) setWorkStart(authProfile.working_hours_start);
    if (authProfile?.working_hours_end) setWorkEnd(authProfile.working_hours_end);
    if (authProfile?.energy_pattern) setEnergyPattern(authProfile.energy_pattern as any);
  }, [authProfile, user]);

  const totalSteps = 5;

  const handleSkip = async () => {
    const defaultName = name.trim() || user?.user_metadata?.display_name || user?.email?.split('@')[0] || 'User';
    
    updateLocalProfile({
      name: defaultName,
      primaryGoal: '',
      workingHoursStart: '09:00',
      workingHoursEnd: '17:30',
      energyPattern: 'morning',
      habitsToBuild: [],
    });

    await updateAuthProfile({
      display_name: defaultName,
      working_hours_start: '09:00',
      working_hours_end: '17:30',
      energy_pattern: 'morning',
      onboarding_completed: true,
    });

    completeOnboarding();
    navigate('/');
  };

  const handleComplete = async () => {
    const finalName = name.trim() || user?.user_metadata?.display_name || user?.email?.split('@')[0] || 'User';

    updateLocalProfile({
      name: finalName,
      primaryGoal: primaryGoal.trim(),
      workingHoursStart: workStart,
      workingHoursEnd: workEnd,
      energyPattern,
      habitsToBuild: selectedHabits,
    });

    await updateAuthProfile({
      display_name: finalName,
      working_hours_start: workStart,
      working_hours_end: workEnd,
      energy_pattern: energyPattern,
      onboarding_completed: true,
    });

    // Create ONLY the habits selected by the user
    if (selectedHabits.length > 0) {
      for (let idx = 0; idx < selectedHabits.length; idx++) {
        const habitTitle = selectedHabits[idx];
        await habitStore.addHabit({
          id: generateUUID(),
          name: habitTitle,
          icon: HABIT_ICONS[idx % HABIT_ICONS.length],
          color: HABIT_COLORS[idx % HABIT_COLORS.length],
          frequency: 'daily',
          targetDays: [0, 1, 2, 3, 4, 5, 6],
          createdAt: new Date().toISOString(),
        });
      }
    }

    // Create ONLY the goal entered by the user
    if (primaryGoal.trim()) {
      await goalStore.addGoal({
        id: generateUUID(),
        title: primaryGoal.trim(),
        description: 'Primary objective set during onboarding',
        category: 'personal',
        targetDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        status: 'active',
        milestones: [
          { id: generateUUID(), title: 'Define first milestone', completed: false, completedAt: null },
          { id: generateUUID(), title: 'Establish daily execution routine', completed: false, completedAt: null },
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
        <span className="font-bold text-sm text-[var(--text-primary)]">ZeninFlow</span>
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
        
        {/* Progress indicators */}
        <div className="flex gap-1.5 mb-10">
          {Array.from({ length: totalSteps }).map((_, i) => (
            <div
              key={i}
              className={cn(
                "h-1 flex-1 rounded-full transition-all duration-300",
                i <= step ? "bg-[var(--accent)]" : "bg-[var(--border)]"
              )}
            />
          ))}
        </div>

        {/* Step 0: Name */}
        {step === 0 && (
          <div className="space-y-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)] mb-2">Step 1 of {totalSteps}</p>
              <h1 className="text-3xl sm:text-4xl font-light text-[var(--text-primary)] tracking-tight">
                What should we call you?
              </h1>
              <p className="text-sm text-[var(--text-secondary)] mt-2">
                This helps ZeninFlow personalize your daily briefings and greetings.
              </p>
            </div>

            <input
              type="text"
              autoFocus
              value={name}
              onChange={e => setName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && next()}
              placeholder="Your name"
              className="w-full text-2xl font-normal bg-transparent border-b border-[var(--border-strong)] focus:border-[var(--accent)] outline-none py-2 text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] transition-colors"
            />
          </div>
        )}

        {/* Step 1: Primary Goal */}
        {step === 1 && (
          <div className="space-y-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)] mb-2">Step 2 of {totalSteps}</p>
              <h1 className="text-3xl sm:text-4xl font-light text-[var(--text-primary)] tracking-tight">
                What is your main objective right now?
              </h1>
              <p className="text-sm text-[var(--text-secondary)] mt-2">
                Define the high-impact outcome you want to stay focused on this quarter.
              </p>
            </div>

            <input
              type="text"
              autoFocus
              value={primaryGoal}
              onChange={e => setPrimaryGoal(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && next()}
              placeholder="e.g., Launch version 2.0 or Master TypeScript"
              className="w-full text-2xl font-normal bg-transparent border-b border-[var(--border-strong)] focus:border-[var(--accent)] outline-none py-2 text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] transition-colors"
            />
          </div>
        )}

        {/* Step 2: Working Hours */}
        {step === 2 && (
          <div className="space-y-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)] mb-2">Step 3 of {totalSteps}</p>
              <h1 className="text-3xl sm:text-4xl font-light text-[var(--text-primary)] tracking-tight">
                When do you typically work?
              </h1>
              <p className="text-sm text-[var(--text-secondary)] mt-2">
                ZeninFlow aligns your calendar blocks and score around your working window.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-2">
              <div>
                <label className="text-xs font-medium text-[var(--text-tertiary)] block mb-1.5">Start Time</label>
                <input
                  type="time"
                  value={workStart}
                  onChange={e => setWorkStart(e.target.value)}
                  className="w-full bg-[var(--surface-raised)] border border-[var(--border)] rounded-[var(--radius)] px-3 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)] transition-colors"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[var(--text-tertiary)] block mb-1.5">End Time</label>
                <input
                  type="time"
                  value={workEnd}
                  onChange={e => setWorkEnd(e.target.value)}
                  className="w-full bg-[var(--surface-raised)] border border-[var(--border)] rounded-[var(--radius)] px-3 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)] transition-colors"
                />
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Energy Pattern */}
        {step === 3 && (
          <div className="space-y-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)] mb-2">Step 4 of {totalSteps}</p>
              <h1 className="text-3xl sm:text-4xl font-light text-[var(--text-primary)] tracking-tight">
                When is your peak energy?
              </h1>
              <p className="text-sm text-[var(--text-secondary)] mt-2">
                Schedule your highest-priority deep work during your natural flow state.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {ENERGY_PATTERNS.map(p => (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => setEnergyPattern(p.value)}
                  className={cn(
                    "p-4 rounded-[var(--radius-md)] border text-left transition-all",
                    energyPattern === p.value
                      ? "border-[var(--accent)] bg-[var(--accent-dim)]"
                      : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)]"
                  )}
                >
                  <p className={cn("text-sm font-medium", energyPattern === p.value ? "text-[var(--accent)]" : "text-[var(--text-primary)]")}>
                    {p.label}
                  </p>
                  <p className="text-xs text-[var(--text-tertiary)] mt-1">{p.desc}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 4: Suggested Habits */}
        {step === 4 && (
          <div className="space-y-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)] mb-2">Step 5 of {totalSteps}</p>
              <h1 className="text-3xl sm:text-4xl font-light text-[var(--text-primary)] tracking-tight">
                Choose habits to build
              </h1>
              <p className="text-sm text-[var(--text-secondary)] mt-2">
                Select any daily routines you'd like to track. Only selected habits will be created.
              </p>
            </div>

            <div className="flex flex-wrap gap-2 pt-2 max-h-60 overflow-y-auto pr-1">
              {SUGGESTED_HABITS.map(habit => {
                const isSelected = selectedHabits.includes(habit);
                return (
                  <button
                    key={habit}
                    type="button"
                    onClick={() => toggleHabit(habit)}
                    className={cn(
                      "px-3 py-1.5 rounded-full text-xs font-medium border transition-all",
                      isSelected
                        ? "bg-[var(--accent)] border-[var(--accent)] text-white shadow-xs"
                        : "bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                    )}
                  >
                    {habit}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Action Controls */}
        <div className="flex items-center justify-between mt-12 pt-6 border-t border-[var(--border)]">
          {step > 0 ? (
            <button
              onClick={prev}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors px-3 py-2"
            >
              <ArrowLeft size={14} /> Back
            </button>
          ) : (
            <div />
          )}

          <button
            onClick={next}
            className="inline-flex items-center gap-2 bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] px-6 py-2.5 rounded-[var(--radius)] text-sm font-medium transition-colors shadow-sm"
          >
            {step === totalSteps - 1 ? 'Enter Workspace' : 'Continue'}
            <ArrowRight size={14} />
          </button>
        </div>

      </div>
    </div>
  );
}
