import { useState, useMemo } from 'react';
import type React from 'react';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { 
  Plus, 
  Circle, 
  Calendar,
  Activity,
  Timer,
  CheckSquare,
  Check,
  Flame,
  ArrowRight,
  Target,
  Play,
  Pause
} from 'lucide-react';
import { PageShell } from '../components/layout/PageShell';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { useAppStore } from '../stores/useAppStore';
import { useAuthStore } from '../stores/useAuthStore';
import { useTaskStore } from '../stores/useTaskStore';
import { useHabitStore } from '../stores/useHabitStore';
import { usePlannerStore } from '../stores/usePlannerStore';
import { useFocusStore } from '../stores/useFocusStore';
import { useGoalStore } from '../stores/useGoalStore';
import { calculateTodayScore, cn, formatTime, getGoalProgress, generateUUID } from '../lib/utils';

export default function Dashboard() {
  const navigate = useNavigate();
  const { userProfile } = useAppStore();
  const authUser = useAuthStore(state => state.user);
  const authProfile = useAuthStore(state => state.profile);
  const displayName = authProfile?.display_name || authUser?.user_metadata?.display_name || authUser?.email?.split('@')[0] || userProfile?.name;
  
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [isAddingTask, setIsAddingTask] = useState(false);
  
  // Data stores
  const tasks = useTaskStore(state => state.tasks);
  const getTasksForToday = useTaskStore(state => state.getTasksForToday);
  const todayTasks = useMemo(() => {
    // Explicitly reference tasks to trigger recalculation on task mutations
    if (tasks.length < 0) return [];
    return getTasksForToday();
  }, [tasks, getTasksForToday]);
  
  const addTask = useTaskStore(state => state.addTask);
  const toggleTaskComplete = useTaskStore(state => state.toggleComplete);
  
  const habits = useHabitStore(state => state.habits);
  const completions = useHabitStore(state => state.completions);
  const toggleHabit = useHabitStore(state => state.toggleCompletion);
  const getHabitsWithStats = useHabitStore(state => state.getHabitsWithStats);
  const habitsWithStats = getHabitsWithStats();
  
  const getBlocksForDate = usePlannerStore(state => state.getBlocksForDate);
  const blocks = getBlocksForDate(new Date());

  const { activeTimer, getSessionsForDate } = useFocusStore();
  const todaySessions = getSessionsForDate(new Date());
  
  const goals = useGoalStore(state => state.goals);
  const activeGoals = goals.filter(g => g.status === 'active');

  // Calculations
  const todayStr = format(new Date(), 'yyyy-MM-dd');
  
  const completedTasksToday = todayTasks.filter(t => t.status === 'done').length;
  const totalTasksToday = todayTasks.length;

  const habitCompletionsToday = completions.filter(c => c.date === todayStr).length;
  const totalHabitsToday = habits.length;
  
  const focusMinutesToday = todaySessions.reduce((acc, s) => acc + s.actualMinutes, 0);
  const totalScheduledBlocks = blocks.length;

  const todayScore = calculateTodayScore(
    tasks,
    habitCompletionsToday,
    totalHabitsToday,
    focusMinutesToday,
    0,
    totalScheduledBlocks
  );

  const getScoreHeadline = (score: number) => {
    if (score === 0) return "Ready to start your day?";
    if (score < 30) return 'Building daily momentum.';
    if (score < 70) return 'Great flow and focus.';
    if (score < 100) return 'Super productive day!';
    return 'Incredible day — all goals met!';
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTaskTitle.trim();
    if (!title) return;
    
    setNewTaskTitle('');
    setIsAddingTask(false);

    const now = new Date().toISOString();
    await addTask({
      id: generateUUID(),
      title,
      description: '',
      status: 'today',
      priority: 'medium',
      category: 'work',
      dueDate: todayStr,
      dueTime: null,
      completedAt: null,
      createdAt: now,
      updatedAt: now
    });
  };

  const dateStr = new Intl.DateTimeFormat('en-US', { 
    weekday: 'long', 
    month: 'long', 
    day: 'numeric' 
  }).format(new Date());

  return (
    <PageShell>
      <div className="flex flex-col slide-up max-w-6xl mx-auto w-full pb-16">
        
        {/* Greeting Header */}
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between mb-6 gap-2">
          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold text-[var(--text-primary)] tracking-tight">
              Good morning{displayName ? `, ${displayName}` : ''}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
              {dateStr} · {getScoreHeadline(todayScore)}
            </p>
          </div>
          
          <div className="flex items-center gap-2">
            <span className="text-xs text-[var(--text-tertiary)]">Today's Score:</span>
            <div className="flex items-center gap-1.5 px-3 py-1 bg-[var(--surface-raised)] border border-[var(--border)] rounded-full">
              <span className="text-sm font-semibold text-[var(--accent)] font-mono">{todayScore}</span>
              <span className="text-[10px] text-[var(--text-tertiary)]">/100</span>
            </div>
          </div>
        </div>

        {/* Overview metrics strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-[var(--border)] rounded-[var(--radius-lg)] overflow-hidden mb-8">
          <div className="bg-[var(--surface)] p-3.5 flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-[var(--accent-dim)] text-[var(--accent)] flex items-center justify-center shrink-0">
              <CheckSquare size={15} />
            </div>
            <div>
              <p className="text-lg font-semibold text-[var(--text-primary)] font-mono leading-none">
                {completedTasksToday}/{totalTasksToday}
              </p>
              <p className="text-[10px] text-[var(--text-tertiary)] uppercase tracking-wider font-semibold mt-1">Tasks Done</p>
            </div>
          </div>

          <div className="bg-[var(--surface)] p-3.5 flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center shrink-0">
              <Activity size={15} />
            </div>
            <div>
              <p className="text-lg font-semibold text-[var(--text-primary)] font-mono leading-none">
                {habitCompletionsToday}/{totalHabitsToday}
              </p>
              <p className="text-[10px] text-[var(--text-tertiary)] uppercase tracking-wider font-semibold mt-1">Habits Done</p>
            </div>
          </div>

          <div className="bg-[var(--surface)] p-3.5 flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-indigo-500/10 text-indigo-400 flex items-center justify-center shrink-0">
              <Timer size={15} />
            </div>
            <div>
              <p className="text-lg font-semibold text-[var(--text-primary)] font-mono leading-none">
                {focusMinutesToday}m
              </p>
              <p className="text-[10px] text-[var(--text-tertiary)] uppercase tracking-wider font-semibold mt-1">Focus Time</p>
            </div>
          </div>

          <div className="bg-[var(--surface)] p-3.5 flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-amber-500/10 text-amber-400 flex items-center justify-center shrink-0">
              <Calendar size={15} />
            </div>
            <div>
              <p className="text-lg font-semibold text-[var(--text-primary)] font-mono leading-none">
                {blocks.length}
              </p>
              <p className="text-[10px] text-[var(--text-tertiary)] uppercase tracking-wider font-semibold mt-1">Time Blocks</p>
            </div>
          </div>
        </div>

        {/* Main 2-Column Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left Column (Tasks & Schedule) */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            
            {/* Today's Tasks Card */}
            <Card>
              <CardHeader className="flex-row items-center justify-between mb-2">
                <CardTitle className="flex items-center gap-2">
                  <CheckSquare size={15} className="text-[var(--accent)]" />
                  Today's Tasks
                </CardTitle>
                <button
                  onClick={() => setIsAddingTask(!isAddingTask)}
                  className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors flex items-center gap-1"
                >
                  <Plus size={14} /> Add Task
                </button>
              </CardHeader>
              <CardContent>
                {isAddingTask && (
                  <form onSubmit={handleAddTask} className="mb-3">
                    <input
                      type="text"
                      autoFocus
                      placeholder="What do you want to accomplish today?"
                      value={newTaskTitle}
                      onChange={(e) => setNewTaskTitle(e.target.value)}
                      onBlur={() => { if(!newTaskTitle) setIsAddingTask(false); }}
                      className="w-full bg-[var(--surface-raised)] border border-[var(--border-focus)] rounded-[var(--radius)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none placeholder:text-[var(--text-tertiary)]"
                    />
                  </form>
                )}

                {todayTasks.length === 0 && !isAddingTask ? (
                  <div className="py-8 text-center flex flex-col items-center justify-center">
                    <p className="text-xs text-[var(--text-secondary)] mb-3">No tasks scheduled for today.</p>
                    <Button 
                      size="sm" 
                      variant="secondary"
                      onClick={() => setIsAddingTask(true)} 
                      icon={<Plus size={13} />}
                    >
                      Add Task
                    </Button>
                  </div>
                ) : (
                  <div className="divide-y divide-[var(--border)]">
                    {todayTasks.map((task) => (
                      <div 
                        key={task.id} 
                        className="flex items-center gap-3 py-2.5 px-2 hover:bg-[var(--surface-raised)] rounded-[var(--radius-sm)] transition-colors group cursor-pointer"
                        onClick={() => toggleTaskComplete(task.id)}
                      >
                        <button 
                          type="button"
                          className="text-[var(--text-tertiary)] transition-colors shrink-0 flex items-center justify-center w-5 h-5"
                        >
                          {task.status === 'done' ? (
                            <div className="w-4.5 h-4.5 rounded bg-[var(--accent)] text-white flex items-center justify-center check-pop">
                              <Check size={13} className="stroke-[3]" />
                            </div>
                          ) : (
                            <Circle size={15} className="group-hover:text-[var(--accent)]" />
                          )}
                        </button>
                        
                        <span className={cn(
                          'text-xs flex-1 truncate transition-colors font-medium',
                          task.status === 'done' ? 'text-[var(--text-tertiary)] line-through opacity-70' : 'text-[var(--text-primary)]'
                        )}>
                          {task.title}
                        </span>

                        {task.priority && (
                          <span className={cn(
                            'text-[9px] px-1.5 py-0.5 rounded-[var(--radius-sm)] font-medium capitalize',
                            task.priority === 'urgent' && 'bg-[var(--danger-dim)] text-[var(--danger)]',
                            task.priority === 'high' && 'bg-[var(--warning-dim)] text-[var(--warning)]',
                            task.priority === 'medium' && 'bg-[var(--accent-dim)] text-[var(--accent)]',
                            task.priority === 'low' && 'bg-[var(--surface-overlay)] text-[var(--text-secondary)]',
                          )}>
                            {task.priority}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Today's Schedule Card */}
            <Card>
              <CardHeader className="flex-row items-center justify-between mb-2">
                <CardTitle className="flex items-center gap-2">
                  <Calendar size={15} className="text-amber-400" />
                  Today's Schedule
                </CardTitle>
                <button
                  onClick={() => navigate('/planner')}
                  className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors flex items-center gap-1"
                >
                  Open Planner <ArrowRight size={12} />
                </button>
              </CardHeader>
              <CardContent>
                {blocks.length === 0 ? (
                  <div className="py-6 text-center">
                    <p className="text-xs text-[var(--text-tertiary)] mb-2">No time blocks scheduled for today.</p>
                    <Button size="sm" variant="ghost" onClick={() => navigate('/planner')}>
                      Plan Day
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {blocks.map((block) => (
                      <div 
                        key={block.id} 
                        className="flex items-center justify-between py-2 px-3 bg-[var(--surface-raised)] border border-[var(--border)] rounded-[var(--radius)] hover:border-[var(--border-strong)] transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0 pr-2">
                          <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: 'var(--accent)' }} />
                          <span className="text-xs font-medium text-[var(--text-primary)] truncate">{block.title}</span>
                        </div>
                        <span className="text-[11px] text-[var(--text-tertiary)] font-mono shrink-0">
                          {formatTime(block.startTime)} – {formatTime(block.endTime)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

          </div>

          {/* Right Column (Habits, Focus, Goals) */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            
            {/* Habits Card */}
            <Card>
              <CardHeader className="flex-row items-center justify-between mb-2">
                <CardTitle className="flex items-center gap-2">
                  <Activity size={15} className="text-emerald-400" />
                  Daily Habits
                </CardTitle>
                <button
                  onClick={() => navigate('/habits')}
                  className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                >
                  View all
                </button>
              </CardHeader>
              <CardContent>
                {habitsWithStats.length === 0 ? (
                  <p className="text-xs text-[var(--text-tertiary)] py-4 text-center">No habits tracked yet.</p>
                ) : (
                  <div className="space-y-3">
                    {habitsWithStats.slice(0, 4).map((habit) => {
                      const isDoneToday = completions.some(c => c.habitId === habit.id && c.date === todayStr);

                      return (
                        <div 
                          key={habit.id}
                          className="flex items-center justify-between py-1 px-1 group"
                        >
                          <div 
                            className="flex items-center gap-2 min-w-0 pr-2 cursor-pointer"
                            onClick={() => toggleHabit(habit.id, todayStr)}
                          >
                            <button
                              type="button"
                              className={cn(
                                "w-6 h-6 rounded-full flex items-center justify-center border transition-all shrink-0",
                                isDoneToday 
                                  ? "bg-[var(--accent)] border-[var(--accent)] text-white check-pop" 
                                  : "border-[var(--border-strong)] text-[var(--text-tertiary)] hover:border-[var(--accent)]"
                              )}
                              style={isDoneToday ? { backgroundColor: habit.color || 'var(--accent)', borderColor: habit.color } : {}}
                            >
                              {isDoneToday ? <Check size={11} className="stroke-[3]" /> : null}
                            </button>
                            
                            <span className={cn(
                              'text-xs truncate transition-colors font-medium',
                              isDoneToday ? 'text-[var(--text-tertiary)] line-through opacity-75' : 'text-[var(--text-primary)]'
                            )}>
                              {habit.name}
                            </span>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {habit.currentStreak > 0 && (
                              <span className="text-[10px] text-amber-400 flex items-center gap-0.5 font-medium">
                                <Flame size={11} /> {habit.currentStreak}d
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Focus Card */}
            <Card>
              <CardHeader className="flex-row items-center justify-between mb-2">
                <CardTitle className="flex items-center gap-2">
                  <Timer size={15} className="text-indigo-400" />
                  Focus & Flow
                </CardTitle>
                {activeTimer.status === 'running' && (
                  <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-[var(--accent-dim)] text-[var(--accent)] animate-pulse">
                    Running
                  </span>
                )}
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <p className="text-sm font-medium text-[var(--text-primary)]">
                      {focusMinutesToday} minutes today
                    </p>
                    <p className="text-[11px] text-[var(--text-tertiary)] mt-0.5">
                      {todaySessions.length} sessions completed
                    </p>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => navigate('/focus')}
                    icon={activeTimer.status === 'running' ? <Pause size={13} /> : <Play size={13} className="fill-current" />}
                  >
                    {activeTimer.status === 'running' ? 'Resume Session' : 'Start Focus'}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Goals Card */}
            <Card>
              <CardHeader className="flex-row items-center justify-between mb-2">
                <CardTitle className="flex items-center gap-2">
                  <Target size={15} className="text-rose-400" />
                  Top Goal
                </CardTitle>
                <button
                  onClick={() => navigate('/goals')}
                  className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                >
                  View all
                </button>
              </CardHeader>
              <CardContent>
                {activeGoals.length > 0 ? (
                  <div>
                    <div className="flex justify-between items-baseline mb-1.5">
                      <span className="text-xs font-medium text-[var(--text-primary)] truncate">
                        {activeGoals[0].title}
                      </span>
                      <span className="text-xs text-[var(--text-tertiary)] font-mono">
                        {getGoalProgress(activeGoals[0].milestones)}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-[var(--surface-raised)] rounded-full overflow-hidden mb-2">
                      <div 
                        className="h-full bg-[var(--accent)] transition-all duration-500"
                        style={{ width: `${getGoalProgress(activeGoals[0].milestones)}%` }}
                      />
                    </div>
                    <span className="text-[10px] text-[var(--text-tertiary)]">
                      {activeGoals[0].milestones.filter(m => m.completed).length}/{activeGoals[0].milestones.length} milestones complete
                    </span>
                  </div>
                ) : (
                  <p className="text-xs text-[var(--text-tertiary)] py-2 text-center">No active goals. Set a goal to track progress.</p>
                )}
              </CardContent>
            </Card>

          </div>
        </div>
      </div>
    </PageShell>
  );
}
