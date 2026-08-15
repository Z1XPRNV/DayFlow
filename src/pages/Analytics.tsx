import { useState, useMemo } from 'react';
import { useTaskStore } from '../stores/useTaskStore';
import { useHabitStore } from '../stores/useHabitStore';
import { useFocusStore } from '../stores/useFocusStore';
import { useGoalStore } from '../stores/useGoalStore';
import { subDays, format } from 'date-fns';
import { ResponsiveContainer, BarChart, Bar, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { cn } from '../lib/utils';
import { Activity } from 'lucide-react';

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-[var(--surface-raised)] border border-[var(--border-strong)] rounded-[var(--radius)] p-2.5 shadow-md">
        <p className="font-semibold text-xs text-[var(--text-primary)] mb-2">{label}</p>
        {payload.map((entry: any, index: number) => (
          <div key={index} className="flex items-center gap-2 text-xs">
            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
            <span className="text-[var(--text-secondary)]">{entry.name}:</span>
            <span className="font-medium text-[var(--text-primary)]">{entry.value}</span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

export default function Analytics() {
  const [period, setPeriod] = useState<7 | 30>(7);
  
  const tasks = useTaskStore(state => state.tasks);
  const completions = useHabitStore(state => state.completions);
  const focusSessions = useFocusStore(state => state.sessions);
  const goals = useGoalStore(state => state.goals);

  const { summary, chartData } = useMemo(() => {
    const today = new Date();
    
    let totalTasksCompleted = 0;
    let totalFocusMinutes = 0;
    
    const data = [];
    
    for (let i = period - 1; i >= 0; i--) {
      const d = subDays(today, i);
      const dateStr = format(d, 'yyyy-MM-dd');
      const shortDate = format(d, 'MMM d');
      
      const dayTasks = tasks.filter(t => t.status === 'done' && t.completedAt && t.completedAt.startsWith(dateStr));
      totalTasksCompleted += dayTasks.length;
      
      const dayFocus = focusSessions.filter(s => s.completedAt.startsWith(dateStr)).reduce((acc, s) => acc + s.actualMinutes, 0);
      totalFocusMinutes += dayFocus;
      
      const dayHabits = completions.filter(c => c.date === dateStr).length;
      
      data.push({
        name: shortDate,
        tasks: dayTasks.length,
        focus: dayFocus,
        habits: dayHabits
      });
    }

    const habitConsistency = completions.length > 0 ? Math.min(100, Math.round((completions.length / (period * 3)) * 100)) : 0;
    const activeGoalsCount = goals.filter(g => g.status === 'active').length;

    return {
      summary: {
        tasksCompleted: totalTasksCompleted,
        focusMinutes: totalFocusMinutes,
        habitConsistency: habitConsistency,
        activeGoals: activeGoalsCount
      },
      chartData: data
    };
  }, [tasks, completions, focusSessions, goals, period]);

  if (chartData.length === 0) {
    return (
      <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6">
         <div className="flex flex-col items-center justify-center py-20 text-center">
          <Activity className="w-12 h-12 text-[var(--text-tertiary)] mb-4" />
          <p className="text-[var(--text-primary)] font-medium mb-1">No data yet</p>
          <p className="text-sm text-[var(--text-secondary)] mb-6">Complete tasks and habits to see analytics.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
        <div>
          <h1 className="text-xl font-semibold text-[var(--text-primary)]">Analytics</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">Track your productivity trends</p>
        </div>
        
        <div className="flex bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius)] p-0.5">
          <button
            onClick={() => setPeriod(7)}
            className={cn(
              "px-3 py-1 text-xs transition-colors",
              period === 7 
                ? "bg-[var(--surface-raised)] text-[var(--text-primary)] font-medium rounded-[var(--radius-sm)]" 
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            )}
          >
            7D
          </button>
          <button
            onClick={() => setPeriod(30)}
            className={cn(
              "px-3 py-1 text-xs transition-colors",
              period === 30 
                ? "bg-[var(--surface-raised)] text-[var(--text-primary)] font-medium rounded-[var(--radius-sm)]" 
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            )}
          >
            30D
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-[var(--border)] rounded-[var(--radius-lg)] overflow-hidden mb-8">
        <div className="bg-[var(--surface)] p-4">
          <p className="text-2xl font-semibold text-[var(--text-primary)]">{summary.tasksCompleted}</p>
          <p className="text-xs text-[var(--text-tertiary)] mt-1">tasks completed</p>
        </div>
        <div className="bg-[var(--surface)] p-4">
          <p className="text-2xl font-semibold text-[var(--text-primary)] flex items-baseline gap-0.5">
            {Math.floor(summary.focusMinutes / 60)}<span className="text-sm text-[var(--text-tertiary)] font-normal">h</span> {summary.focusMinutes % 60}<span className="text-sm text-[var(--text-tertiary)] font-normal">m</span>
          </p>
          <p className="text-xs text-[var(--text-tertiary)] mt-1">focus time</p>
        </div>
        <div className="bg-[var(--surface)] p-4">
          <p className="text-2xl font-semibold text-[var(--text-primary)] flex items-baseline gap-0.5">
            {summary.habitConsistency}<span className="text-sm text-[var(--text-tertiary)] font-normal">%</span>
          </p>
          <p className="text-xs text-[var(--text-tertiary)] mt-1">habit consistency</p>
        </div>
        <div className="bg-[var(--surface)] p-4">
          <p className="text-2xl font-semibold text-[var(--text-primary)]">{summary.activeGoals}</p>
          <p className="text-xs text-[var(--text-tertiary)] mt-1">active goals</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div>
          <h3 className="text-sm font-semibold text-[var(--text-secondary)] mb-4">Tasks Completed</h3>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 0, right: 0, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-strong)" strokeOpacity={0.5} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'var(--text-tertiary)' }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'var(--text-tertiary)' }} />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: 'var(--surface-raised)' }} />
                <Bar dataKey="tasks" name="Tasks" fill="var(--accent)" radius={[4, 4, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-[var(--text-secondary)] mb-4">Focus Minutes</h3>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 0, right: 0, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorFocus" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--accent-dim)" stopOpacity={1}/>
                    <stop offset="95%" stopColor="var(--accent-dim)" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-strong)" strokeOpacity={0.5} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'var(--text-tertiary)' }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'var(--text-tertiary)' }} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="focus" name="Minutes" stroke="var(--accent)" strokeWidth={2} fillOpacity={1} fill="url(#colorFocus)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
