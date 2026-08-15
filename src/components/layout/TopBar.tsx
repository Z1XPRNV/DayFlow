import { format } from 'date-fns';
import { useHabitStore } from '../../stores/useHabitStore';

export function TopBar() {
  const habits = useHabitStore(state => state.habits);
  const completions = useHabitStore(state => state.completions);

  const todayStr = new Date().toISOString().split('T')[0];
  const completedToday = completions.filter(c => c.date === todayStr).length;
  const habitsRemaining = Math.max(0, habits.length - completedToday);
  
  const dateString = format(new Date(), 'EEEE, MMMM d');

  return (
    <header className="h-[var(--topbar-h)] flex items-center justify-between px-6 border-b border-[var(--border)] bg-[var(--bg)] shrink-0">
      <div className="text-sm font-medium text-[var(--text-secondary)]">
        {dateString}
      </div>
      {habitsRemaining > 0 && (
        <div className="text-xs text-[var(--text-tertiary)]">
          {habitsRemaining} {habitsRemaining === 1 ? 'habit' : 'habits'} remaining
        </div>
      )}
    </header>
  );
}
