import { useState, useMemo } from 'react';
import { useTaskStore } from '../stores/useTaskStore';
import { useHabitStore } from '../stores/useHabitStore';
import { useFocusStore } from '../stores/useFocusStore';
import { useGoalStore } from '../stores/useGoalStore';
import { subDays, format, parseISO, startOfDay } from 'date-fns';
import { ResponsiveContainer, BarChart, Bar, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { PageShell } from '../components/layout/PageShell';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import { TASK_CATEGORIES, TASK_PRIORITIES } from '../lib/constants';
import { getGoalProgress } from '../lib/utils';
import { Activity, CheckCircle2, Clock, Flame, Target, BarChart3, PieChart } from 'lucide-react';
import { cn } from '../lib/utils';

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-[var(--surface-raised)] border border-[var(--border-strong)] rounded-[var(--radius)] p-2.5 shadow-lg text-xs">
        <p className="font-semibold text-[var(--text-primary)] mb-1.5">{label}</p>
        {payload.map((entry: any, index: number) => (
          <div key={index} className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
            <span className="text-[var(--text-secondary)]">{entry.name}:</span>
            <span className="font-semibold text-[var(--text-primary)] font-mono">{entry.value}</span>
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
  const { completions, getHabitsWithStats } = useHabitStore();
  const habitsWithStats = getHabitsWithStats();
  const focusSessions = useFocusStore(state => state.sessions);
  const goals = useGoalStore(state => state.goals);

  const { summary, chartData, categoryStats, priorityStats, habitStats } = useMemo(() => {
    const today = new Date();
    const periodStart = startOfDay(subDays(today, period - 1));
    
    let totalTasksCompleted = 0;
    let totalFocusMinutes = 0;
    
    const data = [];
    
    for (let i = period - 1; i >= 0; i--) {
      const d = subDays(today, i);
      const dateStr = format(d, 'yyyy-MM-dd');
      const shortDate = format(d, 'MMM d');
      
      const dayTasks = tasks.filter(t => t.status === 'done' && t.completedAt && t.completedAt.startsWith(dateStr));
      totalTasksCompleted += dayTasks.length;
      
      const dayFocus = focusSessions
        .filter(s => s.completedAt && s.completedAt.startsWith(dateStr))
        .reduce((acc, s) => acc + s.actualMinutes, 0);
      totalFocusMinutes += dayFocus;
      
      const dayHabits = completions.filter(c => c.date === dateStr).length;
      
      data.push({
        name: shortDate,
        tasks: dayTasks.length,
        focus: dayFocus,
        habits: dayHabits
      });
    }

    const allTasksCount = tasks.length;
    const completedTasksCount = tasks.filter(t => t.status === 'done').length;
    const completionRate = allTasksCount > 0 ? Math.round((completedTasksCount / allTasksCount) * 100) : 0;

    // Habit Consistency
    const activeHabitCount = habitsWithStats.length;
    const totalExpectedHabits = activeHabitCount * period;
    const habitConsistency = totalExpectedHabits > 0 
      ? Math.min(100, Math.round((completions.filter(c => parseISO(c.date) >= periodStart).length / totalExpectedHabits) * 100))
      : 0;

    // Category breakdown
    const categoryCounts: Record<string, number> = {};
    tasks.forEach(t => {
      categoryCounts[t.category] = (categoryCounts[t.category] || 0) + 1;
    });

    const categoryStatsArray = TASK_CATEGORIES.map(cat => ({
      ...cat,
      count: categoryCounts[cat.value] || 0,
      percentage: allTasksCount > 0 ? Math.round(((categoryCounts[cat.value] || 0) / allTasksCount) * 100) : 0
    })).filter(c => c.count > 0);

    // Priority breakdown
    const priorityCounts: Record<string, number> = {};
    tasks.forEach(t => {
      priorityCounts[t.priority] = (priorityCounts[t.priority] || 0) + 1;
    });

    const priorityStatsArray = TASK_PRIORITIES.map(p => ({
      ...p,
      count: priorityCounts[p.value] || 0,
      percentage: allTasksCount > 0 ? Math.round(((priorityCounts[p.value] || 0) / allTasksCount) * 100) : 0
    }));

    // Habit performance
    const strongestHabit = habitsWithStats.length > 0 
      ? [...habitsWithStats].sort((a, b) => b.completionPercentage - a.completionPercentage)[0]
      : null;

    const bestStreak = habitsWithStats.length > 0 
      ? Math.max(...habitsWithStats.map(h => h.bestStreak)) 
      : 0;

    // Goals Stats
    const activeGoals = goals.filter(g => g.status === 'active');
    const completedGoals = goals.filter(g => g.status === 'completed');
    const avgGoalProgress = activeGoals.length > 0
      ? Math.round(activeGoals.reduce((acc, g) => acc + getGoalProgress(g.milestones), 0) / activeGoals.length)
      : 0;

    return {
      summary: {
        tasksCompleted: totalTasksCompleted,
        focusMinutes: totalFocusMinutes,
        habitConsistency,
        completionRate,
        activeGoalsCount: activeGoals.length,
        completedGoalsCount: completedGoals.length,
        avgGoalProgress,
        bestStreak
      },
      chartData: data,
      categoryStats: categoryStatsArray,
      priorityStats: priorityStatsArray,
      habitStats: {
        strongestHabit,
        bestStreak,
        all: habitsWithStats
      },
      goalStats: {
        active: activeGoals,
        completed: completedGoals,
        avgProgress: avgGoalProgress
      }
    };
  }, [tasks, completions, focusSessions, goals, habitsWithStats, period]);

  return (
    <PageShell
      title="Analytics"
      subtitle="Productivity trends, deep work insights, and habit consistency"
      actions={
        <div className="flex bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius)] p-0.5">
          <button
            onClick={() => setPeriod(7)}
            className={cn(
              "px-3 py-1 text-xs transition-colors",
              period === 7 
                ? "bg-[var(--surface-raised)] text-[var(--text-primary)] font-medium rounded-[var(--radius-sm)] shadow-xs" 
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            )}
          >
            Last 7 Days
          </button>
          <button
            onClick={() => setPeriod(30)}
            className={cn(
              "px-3 py-1 text-xs transition-colors",
              period === 30 
                ? "bg-[var(--surface-raised)] text-[var(--text-primary)] font-medium rounded-[var(--radius-sm)] shadow-xs" 
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            )}
          >
            Last 30 Days
          </button>
        </div>
      }
    >
      {/* 5 Top Summary Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-px bg-[var(--border)] rounded-[var(--radius-lg)] overflow-hidden mb-8">
        <div className="bg-[var(--surface)] p-4">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-[var(--text-tertiary)] font-medium">Tasks Completed</span>
            <CheckCircle2 size={14} className="text-[var(--accent)]" />
          </div>
          <p className="text-2xl font-semibold text-[var(--text-primary)] font-mono">{summary.tasksCompleted}</p>
          <p className="text-[11px] text-[var(--text-tertiary)] mt-1">{summary.completionRate}% completion rate</p>
        </div>

        <div className="bg-[var(--surface)] p-4">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-[var(--text-tertiary)] font-medium">Focus Time</span>
            <Clock size={14} className="text-indigo-400" />
          </div>
          <p className="text-2xl font-semibold text-[var(--text-primary)] font-mono flex items-baseline gap-0.5">
            {Math.floor(summary.focusMinutes / 60)}<span className="text-sm font-normal text-[var(--text-tertiary)]">h</span> {summary.focusMinutes % 60}<span className="text-sm font-normal text-[var(--text-tertiary)]">m</span>
          </p>
          <p className="text-[11px] text-[var(--text-tertiary)] mt-1">{Math.round(summary.focusMinutes / period)}m daily avg</p>
        </div>

        <div className="bg-[var(--surface)] p-4">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-[var(--text-tertiary)] font-medium">Habit Consistency</span>
            <Activity size={14} className="text-emerald-400" />
          </div>
          <p className="text-2xl font-semibold text-[var(--text-primary)] font-mono">
            {summary.habitConsistency}%
          </p>
          <p className="text-[11px] text-[var(--text-tertiary)] mt-1">{habitsWithStats.length} active habits</p>
        </div>

        <div className="bg-[var(--surface)] p-4">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-[var(--text-tertiary)] font-medium">Best Streak</span>
            <Flame size={14} className="text-amber-400" />
          </div>
          <p className="text-2xl font-semibold text-[var(--text-primary)] font-mono flex items-baseline gap-0.5">
            {summary.bestStreak}<span className="text-sm font-normal text-[var(--text-tertiary)]"> days</span>
          </p>
          <p className="text-[11px] text-[var(--text-tertiary)] mt-1">
            {habitStats.strongestHabit ? habitStats.strongestHabit.name : 'No active streak'}
          </p>
        </div>

        <div className="bg-[var(--surface)] p-4 col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-[var(--text-tertiary)] font-medium">Goal Progress</span>
            <Target size={14} className="text-rose-400" />
          </div>
          <p className="text-2xl font-semibold text-[var(--text-primary)] font-mono">
            {summary.avgGoalProgress}%
          </p>
          <p className="text-[11px] text-[var(--text-tertiary)] mt-1">{summary.activeGoalsCount} active goals</p>
        </div>
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <Card>
          <CardHeader className="flex-row items-center justify-between mb-3">
            <CardTitle className="flex items-center gap-2">
              <BarChart3 size={15} className="text-[var(--accent)]" />
              Tasks Completed ({period}D)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-strong)" strokeOpacity={0.4} />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: 'var(--text-tertiary)' }} dy={8} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: 'var(--text-tertiary)' }} allowDecimals={false} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: 'var(--surface-raised)' }} />
                  <Bar dataKey="tasks" name="Tasks" fill="var(--accent)" radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={true} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between mb-3">
            <CardTitle className="flex items-center gap-2">
              <Clock size={15} className="text-indigo-400" />
              Focus Minutes ({period}D)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorFocus" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="var(--accent)" stopOpacity={0.0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-strong)" strokeOpacity={0.4} />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: 'var(--text-tertiary)' }} dy={8} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: 'var(--text-tertiary)' }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area type="monotone" dataKey="focus" name="Minutes" stroke="var(--accent)" strokeWidth={2} fillOpacity={1} fill="url(#colorFocus)" isAnimationActive={true} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Breakdowns Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Category Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xs uppercase tracking-wider text-[var(--text-secondary)]">
              <PieChart size={13} className="text-[var(--text-tertiary)]" />
              Tasks by Category
            </CardTitle>
          </CardHeader>
          <CardContent>
            {categoryStats.length === 0 ? (
              <p className="text-xs text-[var(--text-tertiary)] py-4 text-center">No categorized tasks</p>
            ) : (
              <div className="space-y-3">
                {categoryStats.map(cat => (
                  <div key={cat.value}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <div className="flex items-center gap-1.5">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: cat.color }} />
                        <span className="text-[var(--text-primary)] font-medium capitalize">{cat.label}</span>
                      </div>
                      <span className="text-[var(--text-tertiary)] font-mono">{cat.count} ({cat.percentage}%)</span>
                    </div>
                    <div className="h-1.5 w-full bg-[var(--surface-raised)] rounded-full overflow-hidden">
                      <div 
                        className="h-full rounded-full transition-all duration-500" 
                        style={{ width: `${cat.percentage}%`, backgroundColor: cat.color }} 
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Priority Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xs uppercase tracking-wider text-[var(--text-secondary)]">
              <Target size={13} className="text-[var(--text-tertiary)]" />
              Priority Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {priorityStats.map(p => (
                <div key={p.value}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-[var(--text-primary)] font-medium capitalize" style={{ color: p.color }}>
                      {p.label}
                    </span>
                    <span className="text-[var(--text-tertiary)] font-mono">{p.count} ({p.percentage}%)</span>
                  </div>
                  <div className="h-1.5 w-full bg-[var(--surface-raised)] rounded-full overflow-hidden">
                    <div 
                      className="h-full rounded-full transition-all duration-500" 
                      style={{ width: `${p.percentage}%`, backgroundColor: p.color }} 
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Habit Consistency Matrix */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xs uppercase tracking-wider text-[var(--text-secondary)]">
              <Flame size={13} className="text-amber-400" />
              Habit Performance
            </CardTitle>
          </CardHeader>
          <CardContent>
            {habitsWithStats.length === 0 ? (
              <p className="text-xs text-[var(--text-tertiary)] py-4 text-center">No habits added yet</p>
            ) : (
              <div className="space-y-3">
                {habitsWithStats.slice(0, 5).map(h => (
                  <div key={h.id}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-[var(--text-primary)] font-medium truncate pr-2">{h.name}</span>
                      <span className="text-[var(--text-tertiary)] font-mono shrink-0">
                        {h.currentStreak}d streak ({Math.round(h.completionPercentage)}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-[var(--surface-raised)] rounded-full overflow-hidden">
                      <div 
                        className="h-full rounded-full transition-all duration-500" 
                        style={{ width: `${h.completionPercentage}%`, backgroundColor: h.color || 'var(--accent)' }} 
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

      </div>
    </PageShell>
  );
}
