import { NavLink, useLocation } from 'react-router-dom';
import { 
  Clock, CheckSquare, Calendar, Activity, 
  Target, Timer, BarChart2, Settings
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { useAuthStore } from '../../stores/useAuthStore';
import { useTaskStore } from '../../stores/useTaskStore';
import { useHabitStore } from '../../stores/useHabitStore';
import { useFocusStore } from '../../stores/useFocusStore';
import { usePlannerStore } from '../../stores/usePlannerStore';
import { calculateTodayScore } from '../../lib/utils';

const NAV_GROUPS = [
  {
    label: 'MAIN',
    items: [
      { name: 'Today', path: '/', icon: Clock },
      { name: 'Tasks', path: '/tasks', icon: CheckSquare },
      { name: 'Planner', path: '/planner', icon: Calendar },
    ],
  },
  {
    label: 'TRACK',
    items: [
      { name: 'Habits', path: '/habits', icon: Activity },
      { name: 'Goals', path: '/goals', icon: Target },
      { name: 'Focus', path: '/focus', icon: Timer },
    ],
  },
  {
    label: 'INSIGHTS',
    items: [
      { name: 'Analytics', path: '/analytics', icon: BarChart2 },
    ],
  },
  {
    label: 'SYSTEM',
    items: [
      { name: 'Settings', path: '/settings', icon: Settings },
    ],
  },
];

export function Sidebar() {
  const location = useLocation();
  const authUser = useAuthStore(state => state.user);
  const authProfile = useAuthStore(state => state.profile);
  const userName = authProfile?.display_name || authUser?.user_metadata?.display_name || authUser?.email?.split('@')[0] || 'User';
  
  const tasks = useTaskStore(state => state.tasks);
  const completions = useHabitStore(state => state.completions);
  const habits = useHabitStore(state => state.habits);
  const focusSessions = useFocusStore(state => state.sessions);
  const timeBlocks = usePlannerStore(state => state.timeBlocks);

  const todayStr = new Date().toISOString().split('T')[0];
  const habitCompletionsToday = completions.filter(c => c.date === todayStr).length;
  const focusMinutesToday = focusSessions.reduce((acc, s) => acc + s.actualMinutes, 0);

  const todayScore = calculateTodayScore(
    tasks,
    habitCompletionsToday,
    habits.length,
    focusMinutesToday,
    0,
    timeBlocks.length
  );

  return (
    <aside className="w-[var(--sidebar-w)] h-screen sticky top-0 flex flex-col bg-[var(--bg)] border-r border-[var(--border)] shrink-0 select-none hidden md:flex">
      <div className="flex-1 flex flex-col overflow-y-auto">
        <div className="p-6 flex items-center gap-3">
          <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-white shrink-0 shadow-sm">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>
          </div>
          <div className="flex flex-col">
            <span className="font-semibold text-sm text-[var(--text-primary)] leading-tight">ZeninFlow</span>
            <span className="text-xs text-[var(--text-tertiary)] leading-tight">Your day, in flow</span>
          </div>
        </div>

        <div className="flex flex-col gap-6 px-4">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="flex flex-col gap-1.5">
              <div className="px-3 text-[10px] font-semibold uppercase tracking-widest text-[var(--text-tertiary)]">
                {group.label}
              </div>
              <nav className="flex flex-col gap-0.5">
                {group.items.map((item) => {
                  const isActive = item.path === '/'
                    ? location.pathname === '/'
                    : location.pathname.startsWith(item.path);
                  
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      className={cn(
                        'flex items-center gap-2.5 px-3 py-[7px] rounded-[var(--radius)] text-[13px] transition-colors',
                        isActive
                          ? 'text-[var(--text-primary)] bg-[var(--surface)] font-medium'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface)]'
                      )}
                    >
                      <item.icon size={15} className={isActive ? 'text-[var(--accent)]' : 'text-[var(--text-tertiary)]'} />
                      <span>{item.name}</span>
                    </NavLink>
                  );
                })}
              </nav>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-[var(--border)] p-3 flex items-center gap-2.5 mt-auto">
        <div className="h-7 w-7 rounded-full bg-[var(--accent)] text-white text-[11px] font-semibold flex items-center justify-center shrink-0">
          {userName.charAt(0).toUpperCase()}
        </div>
        <div className="flex flex-col overflow-hidden">
          <span className="text-[13px] font-medium text-[var(--text-primary)] truncate leading-tight">
            {userName}
          </span>
          <span className="text-[11px] text-[var(--text-tertiary)] leading-tight">
            Score: {todayScore}
          </span>
        </div>
      </div>
    </aside>
  );
}
