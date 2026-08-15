import { useState } from 'react';
import type React from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Plus, 
  Circle, 
  Calendar,
  Activity,
  Timer,
  CheckSquare,
  Check
} from 'lucide-react';
import { PageShell } from '../components/layout/PageShell';
import { Button } from '../components/ui/Button';
import { useAppStore } from '../stores/useAppStore';
import { useTaskStore } from '../stores/useTaskStore';
import { useHabitStore } from '../stores/useHabitStore';
import { usePlannerStore } from '../stores/usePlannerStore';
import { useFocusStore } from '../stores/useFocusStore';
import { useGoalStore } from '../stores/useGoalStore';
import { calculateTodayScore, cn, formatTime } from '../lib/utils';

export default function Dashboard() {
  const navigate = useNavigate();
  const { userProfile } = useAppStore();
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [isAddingTask, setIsAddingTask] = useState(false);
  
  // Data stores
  const tasks = useTaskStore(state => state.tasks);
  const getTasksForToday = useTaskStore(state => state.getTasksForToday);
  const todayTasks = getTasksForToday();
  
  const addTask = useTaskStore(state => state.addTask);
  const toggleTaskComplete = useTaskStore(state => state.toggleComplete);
  
  const habits = useHabitStore(state => state.habits);
  const completions = useHabitStore(state => state.completions);
  const toggleHabit = useHabitStore(state => state.toggleCompletion);
  const getHabitsWithStats = useHabitStore(state => state.getHabitsWithStats);
  const habitsWithStats = getHabitsWithStats();
  
  const getBlocksForDate = usePlannerStore(state => state.getBlocksForDate);
  const blocks = getBlocksForDate(new Date());

  const getSessionsForDate = useFocusStore(state => state.getSessionsForDate);
  const focusSessions = getSessionsForDate(new Date());
  
  const goals = useGoalStore(state => state.goals);
  const getGoalProgress = useGoalStore(state => state.getGoalProgress);
  const activeGoals = goals.filter(g => g.status === 'active');

  // Calculations
  const todayStr = new Date().toISOString().split('T')[0];
  
  const completedTasksToday = todayTasks.filter(t => t.status === 'done').length;
  const totalTasksToday = todayTasks.length;

  const habitCompletionsToday = completions.filter(c => c.date === todayStr).length;
  const totalHabitsToday = habits.length;
  
  const focusMinutesToday = focusSessions.reduce((acc, s) => acc + s.actualMinutes, 0);


  const scheduledBlocksCompleted = 0; 
  const totalScheduledBlocks = blocks.length;

  const todayScore = calculateTodayScore(
    tasks,
    habitCompletionsToday,
    totalHabitsToday,
    focusMinutesToday,
    scheduledBlocksCompleted,
    totalScheduledBlocks
  );

  // Score headline calculation
  const getScoreHeadline = (score: number) => {
    if (score === 0) return "Let's get started today.";
    if (score < 30) return 'Building momentum.';
    if (score < 70) return 'In the flow.';
    if (score < 100) return 'Great progress today.';
    return 'Day accomplished!';
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    
    addTask({
      id: Math.random().toString(36).substr(2, 9),
      title: newTaskTitle,
      description: '',
      status: 'today',
      priority: 'medium',
      category: 'work',
      dueDate: todayStr,
      dueTime: null,
      completedAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    setNewTaskTitle('');
    setIsAddingTask(false);
  };

  // Weekday letters for habit tracker (S M T W T F S)
  const weekdays = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const currentDayIndex = new Date().getDay(); // 0 is Sunday
  
  const dateStr = new Intl.DateTimeFormat('en-US', { 
    weekday: 'long', 
    month: 'long', 
    day: 'numeric' 
  }).format(new Date());

  return (
    <PageShell>
      <div className="flex flex-col slide-up max-w-5xl mx-auto w-full pb-20">
        
        {/* Greeting section */}
        <div className="mb-8 mt-4">
          <h1 className="text-2xl font-semibold text-[var(--text-primary)] tracking-tight">
            Good morning{userProfile?.name ? `, ${userProfile.name}` : ''}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {dateStr} — {getScoreHeadline(todayScore)}
          </p>
        </div>

        {/* Overview metrics strip */}
        <div className="flex flex-wrap items-center gap-6 py-3 px-1 mb-8 border-b border-[var(--border)]">
          <div className="flex items-center gap-2">
            <CheckSquare size={14} className="text-[var(--accent)]" />
            <span className="text-xl font-semibold text-[var(--text-primary)] leading-none">{completedTasksToday}/{totalTasksToday}</span>
            <span className="text-xs text-[var(--text-tertiary)] uppercase tracking-widest font-semibold mt-1">Tasks</span>
          </div>
          <div className="w-px h-6 bg-[var(--border)] hidden sm:block"></div>
          <div className="flex items-center gap-2">
            <Activity size={14} className="text-[var(--accent)]" />
            <span className="text-xl font-semibold text-[var(--text-primary)] leading-none">{habitCompletionsToday}/{totalHabitsToday}</span>
            <span className="text-xs text-[var(--text-tertiary)] uppercase tracking-widest font-semibold mt-1">Habits</span>
          </div>
          <div className="w-px h-6 bg-[var(--border)] hidden sm:block"></div>
          <div className="flex items-center gap-2">
            <Timer size={14} className="text-[var(--accent)]" />
            <span className="text-xl font-semibold text-[var(--text-primary)] leading-none">{focusMinutesToday}</span>
            <span className="text-xs text-[var(--text-tertiary)] uppercase tracking-widest font-semibold mt-1">Focus Min</span>
          </div>
          <div className="w-px h-6 bg-[var(--border)] hidden sm:block"></div>
          <div className="flex items-center gap-2">
            <Calendar size={14} className="text-[var(--accent)]" />
            <span className="text-xl font-semibold text-[var(--text-primary)] leading-none">{blocks.length}</span>
            <span className="text-xs text-[var(--text-tertiary)] uppercase tracking-widest font-semibold mt-1">Blocks</span>
          </div>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          
          {/* Left Column (flex-1 approx col-span-7 or 8) */}
          <div className="lg:col-span-7 flex flex-col gap-10">
            
            {/* Today's Tasks section */}
            <section>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-[11px] font-semibold uppercase tracking-widest text-[var(--text-tertiary)]">Today</h2>
                <button
                  onClick={() => setIsAddingTask(!isAddingTask)}
                  className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                  aria-label="Add task"
                >
                  <Plus size={16} />
                </button>
              </div>

              {isAddingTask && (
                <form onSubmit={handleAddTask} className="mb-3">
                  <input
                    type="text"
                    autoFocus
                    placeholder="What do you want to accomplish?"
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    onBlur={() => { if(!newTaskTitle) setIsAddingTask(false) }}
                    className="w-full bg-transparent border-b border-[var(--border-focus)] px-0 py-2 text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-tertiary)]"
                  />
                </form>
              )}

              {todayTasks.length === 0 && !isAddingTask ? (
                <div className="py-6 flex flex-col items-start gap-3">
                  <p className="text-sm text-[var(--text-secondary)]">Your day is clear.</p>
                  <Button 
                    size="sm" 
                    variant="secondary"
                    onClick={() => setIsAddingTask(true)} 
                    icon={<Plus size={14} />}
                  >
                    Add your first task
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col">
                  {todayTasks.map((task) => (
                    <div 
                      key={task.id} 
                      className="flex items-center gap-3 py-2 px-3 -mx-3 rounded-[var(--radius)] hover:bg-[var(--surface)] transition-colors group cursor-pointer"
                      onClick={() => toggleTaskComplete(task.id)}
                    >
                      <button 
                        className="text-[var(--text-tertiary)] transition-colors shrink-0 flex items-center justify-center w-5 h-5"
                      >
                        {task.status === 'done' ? (
                          <Check size={16} className="text-[var(--accent)]" />
                        ) : (
                          <Circle size={16} className="group-hover:text-[var(--text-secondary)]" />
                        )}
                      </button>
                      <span className={cn(
                        'text-sm flex-1 truncate transition-colors',
                        task.status === 'done' ? 'text-[var(--text-tertiary)] line-through' : 'text-[var(--text-primary)]'
                      )}>
                        {task.title}
                      </span>
                      {task.priority && (
                        <span className={cn(
                          'text-[10px] px-1.5 py-0.5 rounded-[var(--radius)] font-medium capitalize',
                          task.priority === 'urgent' && 'bg-[var(--danger)]/10 text-[var(--danger)]',
                          task.priority === 'high' && 'bg-[var(--warning)]/10 text-[var(--warning)]',
                          task.priority === 'medium' && 'bg-[var(--accent)]/10 text-[var(--accent)]',
                          task.priority === 'low' && 'bg-[var(--text-tertiary)]/10 text-[var(--text-secondary)]',
                        )}>
                          {task.priority}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Schedule section */}
            <section>
              <div className="flex items-center justify-between mb-3 border-t border-[var(--border)] pt-8">
                <h2 className="text-[11px] font-semibold uppercase tracking-widest text-[var(--text-tertiary)]">Schedule</h2>
                <button
                  onClick={() => navigate('/planner')}
                  className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                >
                  Open planner
                </button>
              </div>

              {blocks.length === 0 ? (
                <p className="text-sm text-[var(--text-secondary)] py-2">No time blocked today.</p>
              ) : (
                <div className="flex flex-col">
                  {blocks.map((block) => (
                    <div 
                      key={block.id} 
                      className="flex items-center justify-between py-2.5 px-3 -mx-3 hover:bg-[var(--surface)] rounded-[var(--radius)] transition-colors group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: 'var(--accent)' }} />
                        <span className="text-sm text-[var(--text-primary)]">{block.title}</span>
                      </div>
                      <span className="text-xs text-[var(--text-tertiary)] group-hover:text-[var(--text-secondary)] transition-colors">
                        {formatTime(block.startTime)} – {formatTime(block.endTime)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Right Column */}
          <div className="lg:col-span-5 flex flex-col gap-10 lg:pl-6 lg:border-l lg:border-[var(--border)]">
            
            {/* Habits */}
            <section>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-[11px] font-semibold uppercase tracking-widest text-[var(--text-tertiary)]">Habits</h2>
              </div>
              
              <div className="flex flex-col gap-1">
                {habitsWithStats.slice(0, 5).map((habit) => {
                  const isDoneToday = completions.some(c => c.habitId === habit.id && c.date === todayStr);

                  return (
                    <div 
                      key={habit.id}
                      onClick={() => toggleHabit(habit.id, todayStr)}
                      className="flex flex-col py-2 px-3 -mx-3 rounded-[var(--radius)] hover:bg-[var(--surface)] cursor-pointer transition-colors group gap-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className={cn(
                          'text-sm truncate transition-colors',
                          isDoneToday ? 'text-[var(--text-tertiary)]' : 'text-[var(--text-primary)]'
                        )}>
                          {habit.name}
                        </span>
                        <span className="text-xs text-[var(--text-tertiary)]">
                          {habit.currentStreak > 0 ? `${habit.currentStreak} 🔥` : ''}
                        </span>
                      </div>
                      
                      <div className="flex items-center justify-between w-full max-w-[140px]">
                        {weekdays.map((letter, idx) => {
                          const isToday = idx === currentDayIndex;
                          // Mimicking original functionality checking only today
                          const isCompleted = isToday ? isDoneToday : false;

                          return (
                            <div key={idx} className="flex flex-col items-center gap-1">
                              <span className="text-[9px] text-[var(--text-tertiary)]">{letter}</span>
                              <div 
                                className={cn(
                                  'h-1.5 w-1.5 rounded-full transition-colors',
                                  isToday && isCompleted ? 'bg-[var(--accent)]' :
                                  isToday ? 'bg-[var(--border-strong)]' :
                                  'bg-[var(--surface-raised)]'
                                )}
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
                {habitsWithStats.length === 0 && (
                   <p className="text-sm text-[var(--text-secondary)]">No habits tracked.</p>
                )}
              </div>
            </section>

            {/* Focus */}
            <section>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-[11px] font-semibold uppercase tracking-widest text-[var(--text-tertiary)]">Focus</h2>
              </div>
              <div className="flex flex-col gap-3">
                <p className="text-sm text-[var(--text-secondary)]">
                  <span className="text-[var(--text-primary)] font-medium">{focusMinutesToday}m</span> today
                </p>
                <Button
                  onClick={() => navigate('/focus')}
                  variant="secondary"
                  className="w-full justify-center text-xs"
                >
                  Start session
                </Button>
              </div>
            </section>

            {/* Top Goal */}
            <section>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-[11px] font-semibold uppercase tracking-widest text-[var(--text-tertiary)]">Goals</h2>
              </div>
              
              {activeGoals.length > 0 ? (
                <div className="flex flex-col gap-2">
                  <div className="flex justify-between items-baseline">
                    <span className="text-sm text-[var(--text-primary)] truncate">
                      {activeGoals[0].title}
                    </span>
                    <span className="text-xs text-[var(--text-tertiary)]">
                      {getGoalProgress(activeGoals[0].id)}%
                    </span>
                  </div>
                  <div className="h-1 w-full bg-[var(--surface-raised)] rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-[var(--text-primary)] transition-all"
                      style={{ width: `${getGoalProgress(activeGoals[0].id)}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-[var(--text-tertiary)] mt-1">
                    {activeGoals[0].milestones && activeGoals[0].milestones.length > 0
                      ? `${activeGoals[0].milestones.filter(m => m.completed).length}/${activeGoals[0].milestones.length} milestones`
                      : 'No milestones'}
                  </span>
                </div>
              ) : (
                <p className="text-sm text-[var(--text-secondary)]">
                  No active goals.
                </p>
              )}
            </section>

          </div>
        </div>
      </div>
    </PageShell>
  );
}
