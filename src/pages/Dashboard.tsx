import { useState, useMemo, useEffect } from 'react';
import type React from 'react';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { 
  Plus, 
  Calendar,
  Activity,
  Timer,
  CheckSquare,
  Check,
  Flame,
  Target,
  Play,
  Pause,
  ChevronLeft,
  ChevronRight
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
  const toggleMilestone = useGoalStore(state => state.toggleMilestone);
  const activeGoals = goals.filter(g => g.status === 'active');

  const [currentGoalIndex, setCurrentGoalIndex] = useState(0);

  // Auto-rotate goals every 10 seconds if more than 1 active goal exists
  useEffect(() => {
    if (activeGoals.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentGoalIndex(prev => (prev + 1) % activeGoals.length);
    }, 10000);
    return () => clearInterval(interval);
  }, [activeGoals.length, currentGoalIndex]);

  const safeGoalIndex = activeGoals.length > 0 ? (currentGoalIndex % activeGoals.length) : 0;
  const currentGoal = activeGoals[safeGoalIndex];

  const handlePrevGoal = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (activeGoals.length <= 1) return;
    setCurrentGoalIndex(prev => (prev - 1 + activeGoals.length) % activeGoals.length);
  };

  const handleNextGoal = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (activeGoals.length <= 1) return;
    setCurrentGoalIndex(prev => (prev + 1) % activeGoals.length);
  };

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

  return (
    <PageShell>
      <div className="space-y-6">
        
        {/* Top Greeting & Metric Strip */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[var(--border)]">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-[var(--text-primary)] tracking-tight">
              Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'}, {displayName || 'Friend'}
            </h1>
            <p className="text-xs text-[var(--text-tertiary)] mt-1">
              {format(new Date(), 'EEEE, MMMM d, yyyy')} · <span className="text-[var(--text-secondary)]">{getScoreHeadline(todayScore)}</span>
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-[var(--surface)] border border-[var(--border)] px-3 py-1.5 rounded-[var(--radius)]">
              <Flame size={14} className="text-amber-400" />
              <span className="text-xs text-[var(--text-secondary)]">Score:</span>
              <span className="text-sm font-semibold text-[var(--text-primary)]">{todayScore}</span>
            </div>
          </div>
        </div>

        {/* Overview Metric Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-[var(--border)] rounded-[var(--radius-lg)] overflow-hidden">
          <div className="bg-[var(--surface)] p-3.5 flex items-center gap-3">
            <div className="h-8 w-8 rounded-full bg-[var(--accent-dim)] text-[var(--accent)] flex items-center justify-center shrink-0">
              <CheckSquare size={16} />
            </div>
            <div>
              <p className="text-sm sm:text-base font-semibold text-[var(--text-primary)]">{completedTasksToday}/{totalTasksToday}</p>
              <p className="text-[11px] text-[var(--text-tertiary)]">Tasks Done</p>
            </div>
          </div>

          <div className="bg-[var(--surface)] p-3.5 flex items-center gap-3">
            <div className="h-8 w-8 rounded-full bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
              <Activity size={16} />
            </div>
            <div>
              <p className="text-sm sm:text-base font-semibold text-[var(--text-primary)]">{habitCompletionsToday}/{totalHabitsToday}</p>
              <p className="text-[11px] text-[var(--text-tertiary)]">Habits Done</p>
            </div>
          </div>

          <div className="bg-[var(--surface)] p-3.5 flex items-center gap-3">
            <div className="h-8 w-8 rounded-full bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0">
              <Timer size={16} />
            </div>
            <div>
              <p className="text-sm sm:text-base font-semibold text-[var(--text-primary)]">{focusMinutesToday}m</p>
              <p className="text-[11px] text-[var(--text-tertiary)]">Focus Time</p>
            </div>
          </div>

          <div className="bg-[var(--surface)] p-3.5 flex items-center gap-3">
            <div className="h-8 w-8 rounded-full bg-indigo-500/15 text-indigo-400 flex items-center justify-center shrink-0">
              <Calendar size={16} />
            </div>
            <div>
              <p className="text-sm sm:text-base font-semibold text-[var(--text-primary)]">{totalScheduledBlocks}</p>
              <p className="text-[11px] text-[var(--text-tertiary)]">Time Blocks</p>
            </div>
          </div>
        </div>

        {/* Main Content Grid: 2 Columns */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Left Column (2 Cols): Tasks & Schedule */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Today's Tasks Card */}
            <Card>
              <CardHeader className="flex-row items-center justify-between mb-2">
                <CardTitle className="flex items-center gap-2">
                  <CheckSquare size={15} className="text-[var(--accent)]" />
                  Today's Tasks
                  <span className="text-xs text-[var(--text-tertiary)] font-normal ml-1">
                    ({completedTasksToday}/{totalTasksToday})
                  </span>
                </CardTitle>
                <div className="flex items-center gap-2">
                  {!isAddingTask && (
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => setIsAddingTask(true)}
                      icon={<Plus size={14} />}
                    >
                      Add
                    </Button>
                  )}
                  <button
                    onClick={() => navigate('/tasks')}
                    className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                  >
                    View all
                  </button>
                </div>
              </CardHeader>
              
              <CardContent>
                {isAddingTask && (
                  <form onSubmit={handleAddTask} className="flex gap-2 mb-3">
                    <input
                      type="text"
                      placeholder="What needs to be done today?"
                      value={newTaskTitle}
                      onChange={(e) => setNewTaskTitle(e.target.value)}
                      className="flex-1 bg-[var(--surface-raised)] border border-[var(--border-strong)] rounded-[var(--radius)] px-3 py-1.5 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-focus)]"
                      autoFocus
                    />
                    <Button size="sm" type="submit" disabled={!newTaskTitle.trim()}>
                      Add
                    </Button>
                    <Button variant="secondary" size="sm" type="button" onClick={() => setIsAddingTask(false)}>
                      Cancel
                    </Button>
                  </form>
                )}

                {todayTasks.length === 0 && !isAddingTask ? (
                  <div className="text-center py-6">
                    <p className="text-xs text-[var(--text-tertiary)]">No tasks scheduled for today.</p>
                    <button
                      onClick={() => setIsAddingTask(true)}
                      className="text-xs text-[var(--accent)] hover:underline mt-1 inline-block"
                    >
                      + Add a task
                    </button>
                  </div>
                ) : (
                  <div className="space-y-1 divide-y divide-[var(--border)]">
                    {todayTasks.slice(0, 5).map((task) => (
                      <div 
                        key={task.id}
                        onClick={() => toggleTaskComplete(task.id)}
                        className="flex items-center justify-between py-2 group cursor-pointer hover:bg-[var(--surface-raised)] px-2 rounded-[var(--radius-sm)] transition-colors -mx-2"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <button
                            type="button"
                            className={cn(
                              "w-4 h-4 rounded flex items-center justify-center border transition-all shrink-0",
                              task.status === 'done' 
                                ? "bg-[var(--accent)] border-[var(--accent)] text-white" 
                                : "border-[var(--border-strong)] bg-transparent hover:border-[var(--accent)]"
                            )}
                          >
                            {task.status === 'done' && <Check size={11} className="stroke-[3]" />}
                          </button>
                          <span className={cn(
                            "text-xs truncate select-none transition-colors",
                            task.status === 'done' 
                              ? "line-through text-[var(--text-tertiary)] opacity-60" 
                              : "text-[var(--text-primary)]"
                          )}>
                            {task.title}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {task.priority && (
                            <span className={cn(
                              "text-[10px] px-1.5 py-0.5 rounded capitalize font-medium",
                              task.priority === 'urgent' && "bg-rose-500/15 text-rose-400",
                              task.priority === 'high' && "bg-orange-500/15 text-orange-400",
                              task.priority === 'medium' && "bg-amber-500/15 text-amber-400",
                              task.priority === 'low' && "bg-blue-500/15 text-blue-400"
                            )}>
                              {task.priority}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}

                    {todayTasks.length > 5 && (
                      <p 
                        onClick={() => navigate('/tasks')}
                        className="text-xs text-[var(--text-tertiary)] hover:text-[var(--accent)] transition-colors cursor-pointer pt-2 text-center"
                      >
                        +{todayTasks.length - 5} more tasks in Tasks
                      </p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Today's Schedule / Time Blocks Card */}
            <Card>
              <CardHeader className="flex-row items-center justify-between mb-2">
                <CardTitle className="flex items-center gap-2">
                  <Calendar size={15} className="text-indigo-400" />
                  Today's Schedule
                </CardTitle>
                <button
                  onClick={() => navigate('/planner')}
                  className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                >
                  Open Planner
                </button>
              </CardHeader>
              <CardContent>
                {blocks.length === 0 ? (
                  <div className="text-center py-6">
                    <p className="text-xs text-[var(--text-tertiary)]">No time blocks scheduled for today.</p>
                    <button
                      onClick={() => navigate('/planner')}
                      className="text-xs text-[var(--accent)] hover:underline mt-1 inline-block"
                    >
                      Plan your day
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {blocks.map((block) => (
                      <div 
                        key={block.id}
                        className="flex items-center justify-between p-2.5 bg-[var(--surface-raised)] rounded-[var(--radius)] border border-[var(--border)] text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-semibold text-[var(--text-primary)] truncate">{block.title}</span>
                          <span className="text-[10px] text-[var(--text-tertiary)] uppercase font-mono px-1 rounded bg-[var(--surface)] border border-[var(--border)]">
                            {block.category}
                          </span>
                        </div>
                        <span className="text-xs text-[var(--text-secondary)] font-mono shrink-0">
                          {formatTime(block.startTime)} – {formatTime(block.endTime)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

          </div>

          {/* Right Column (1 Col): Habits, Focus, Goal Carousel */}
          <div className="space-y-6">
            
            {/* Habits Card */}
            <Card>
              <CardHeader className="flex-row items-center justify-between mb-2">
                <CardTitle className="flex items-center gap-2">
                  <Activity size={15} className="text-emerald-400" />
                  Habits
                </CardTitle>
                <button
                  onClick={() => navigate('/habits')}
                  className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                >
                  View all
                </button>
              </CardHeader>
              <CardContent>
                {habits.length === 0 ? (
                  <p className="text-xs text-[var(--text-tertiary)] py-2 text-center">No habits added yet.</p>
                ) : (
                  <div className="space-y-2">
                    {habitsWithStats.slice(0, 4).map((habit) => {
                      const isDoneToday = completions.some(c => c.habitId === habit.id && c.date === todayStr);
                      return (
                      <div 
                        key={habit.id}
                        onClick={() => toggleHabit(habit.id, todayStr)}
                        className="flex items-center justify-between p-2 rounded-[var(--radius-sm)] hover:bg-[var(--surface-raised)] transition-colors cursor-pointer group"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <button
                            type="button"
                            className={cn(
                              "w-4 h-4 rounded-full flex items-center justify-center border transition-all shrink-0",
                              isDoneToday
                                ? "border-transparent text-white shadow-xs" 
                                : "border-[var(--border-strong)] bg-transparent hover:border-[var(--accent)]"
                            )}
                            style={isDoneToday ? { backgroundColor: habit.color || 'var(--accent)' } : {}}
                          >
                            {isDoneToday && <Check size={11} className="stroke-[3]" />}
                          </button>
                          <span className={cn(
                            "text-xs truncate select-none transition-colors",
                            isDoneToday
                              ? "text-[var(--text-secondary)] line-through opacity-75" 
                              : "text-[var(--text-primary)]"
                          )}>
                            {habit.name}
                          </span>
                        </div>

                        <div className="flex items-center gap-1 text-[10px] text-[var(--text-tertiary)] shrink-0 font-medium">
                          {habit.currentStreak > 0 && (
                            <span className="flex items-center gap-0.5 text-amber-400">
                              <Flame size={11} /> {habit.currentStreak}d
                            </span>
                          )}
                        </div>
                      </div>
                    )})}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Focus Session Quick Card */}
            <Card>
              <CardHeader className="flex-row items-center justify-between mb-2">
                <CardTitle className="flex items-center gap-2">
                  <Timer size={15} className="text-amber-400" />
                  Focus
                </CardTitle>
                <button
                  onClick={() => navigate('/focus')}
                  className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                >
                  Timer
                </button>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-lg font-bold text-[var(--text-primary)]">
                      {focusMinutesToday} <span className="text-xs font-normal text-[var(--text-tertiary)]">mins today</span>
                    </p>
                    <p className="text-[11px] text-[var(--text-tertiary)]">
                      {activeTimer.status === 'running' ? 'Active session in progress' : 'Ready to start deep work'}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant={activeTimer.status === 'running' ? 'secondary' : 'primary'}
                    onClick={() => navigate('/focus')}
                    icon={activeTimer.status === 'running' ? <Pause size={13} /> : <Play size={13} />}
                  >
                    {activeTimer.status === 'running' ? 'View' : 'Start'}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Goals Carousel Card */}
            <Card className="group relative transition-all">
              <CardHeader className="flex-row items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Target size={15} className="text-rose-400" />
                  <CardTitle className="text-sm font-medium">Goals</CardTitle>
                  {activeGoals.length > 1 && (
                    <span className="text-[11px] font-mono text-[var(--text-tertiary)] bg-[var(--surface-raised)] px-1.5 py-0.5 rounded border border-[var(--border)]">
                      {safeGoalIndex + 1} / {activeGoals.length}
                    </span>
                  )}
                </div>
                
                <div className="flex items-center gap-1.5">
                  {activeGoals.length > 1 && (
                    <div className="flex items-center gap-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={handlePrevGoal}
                        className="h-6 w-6 rounded flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-raised)] transition-colors"
                        title="Previous goal"
                        aria-label="Previous goal"
                      >
                        <ChevronLeft size={13} />
                      </button>
                      <button
                        onClick={handleNextGoal}
                        className="h-6 w-6 rounded flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-raised)] transition-colors"
                        title="Next goal"
                        aria-label="Next goal"
                      >
                        <ChevronRight size={13} />
                      </button>
                    </div>
                  )}
                  <button
                    onClick={() => navigate('/goals')}
                    className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors ml-1"
                  >
                    View all
                  </button>
                </div>
              </CardHeader>
              
              <CardContent>
                {currentGoal ? (
                  <div className="space-y-3">
                    {/* Goal header & progress */}
                    <div>
                      <div className="flex justify-between items-baseline mb-1.5">
                        <span 
                          onClick={() => navigate('/goals')}
                          className="text-xs font-semibold text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors cursor-pointer truncate pr-2"
                        >
                          {currentGoal.title}
                        </span>
                        <span className="text-xs text-[var(--text-tertiary)] font-mono shrink-0">
                          {getGoalProgress(currentGoal.milestones)}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-[var(--surface-raised)] rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-[var(--accent)] transition-all duration-500"
                          style={{ width: `${getGoalProgress(currentGoal.milestones)}%` }}
                        />
                      </div>
                    </div>

                    {/* Milestones checklist */}
                    {currentGoal.milestones && currentGoal.milestones.length > 0 && (
                      <div className="space-y-1.5 pt-1 border-t border-[var(--border)]/60">
                        <div className="flex items-center justify-between text-[10px] text-[var(--text-tertiary)] uppercase tracking-wider font-semibold mb-1">
                          <span>Milestones</span>
                          <span>
                            {currentGoal.milestones.filter(m => m.completed).length}/{currentGoal.milestones.length}
                          </span>
                        </div>

                        {currentGoal.milestones.slice(0, 3).map((m) => (
                          <div 
                            key={m.id}
                            onClick={() => toggleMilestone(currentGoal.id, m.id)}
                            className="flex items-center gap-2 py-1 px-1.5 rounded-[var(--radius-sm)] hover:bg-[var(--surface-raised)] transition-colors cursor-pointer group/m"
                          >
                            <button
                              type="button"
                              className={cn(
                                "w-3.5 h-3.5 rounded flex items-center justify-center border transition-all shrink-0",
                                m.completed 
                                  ? "bg-[var(--accent)] border-[var(--accent)] text-white" 
                                  : "border-[var(--border-strong)] bg-transparent hover:border-[var(--accent)]"
                              )}
                            >
                              {m.completed && <Check size={10} className="stroke-[3]" />}
                            </button>
                            <span className={cn(
                              "text-xs truncate select-none transition-colors",
                              m.completed 
                                ? "line-through text-[var(--text-tertiary)] opacity-75" 
                                : "text-[var(--text-secondary)] group-hover/m:text-[var(--text-primary)]"
                            )}>
                              {m.title}
                            </span>
                          </div>
                        ))}

                        {currentGoal.milestones.length > 3 && (
                          <p 
                            onClick={() => navigate('/goals')}
                            className="text-[11px] text-[var(--text-tertiary)] hover:text-[var(--accent)] transition-colors cursor-pointer pt-0.5 text-right"
                          >
                            +{currentGoal.milestones.length - 3} more milestones
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-[var(--text-tertiary)] py-2 text-center">
                    No active goals. Set a goal to track progress.
                  </p>
                )}
              </CardContent>
            </Card>

          </div>
        </div>
      </div>
    </PageShell>
  );
}
