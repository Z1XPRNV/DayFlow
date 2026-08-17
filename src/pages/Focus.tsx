import { useState, useEffect } from 'react';
import { PageShell } from '../components/layout/PageShell';
import { Card } from '../components/ui/Card';
import { ProgressRing } from '../components/ui/ProgressRing';
import { Button } from '../components/ui/Button';
import { useFocusStore } from '../stores/useFocusStore';
import { useTaskStore } from '../stores/useTaskStore';
import { FOCUS_PRESETS } from '../lib/constants';
import { RotateCcw, Check, Clock, Play, Pause, Square, History } from 'lucide-react';
import { format, parseISO, isToday, isYesterday } from 'date-fns';
import { cn } from '../lib/utils';

export default function Focus() {
  const {
    sessions,
    activeTimer,
    startTimer,
    pauseTimer,
    resumeTimer,
    resetTimer,
    stopTimer,
    completeTimer,
    setDuration,
    setLinkedTaskId,
    getRemainingSeconds,
    getTotalFocusMinutes,
    getSessionsForDate
  } = useFocusStore();

  const tasks = useTaskStore(state => state.tasks);
  const activeTasks = tasks.filter(t => t.status !== 'done');
  
  // Local state to re-render timer smoothly every 250ms
  const [, setTick] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setTick(t => t + 1);

      if (activeTimer.status === 'running') {
        const remaining = getRemainingSeconds();
        if (remaining <= 0) {
          const linkedTask = tasks.find(t => t.id === activeTimer.linkedTaskId);
          completeTimer(linkedTask?.title);
        }
      }
    }, 250);

    return () => clearInterval(interval);
  }, [activeTimer.status, activeTimer.linkedTaskId, getRemainingSeconds, completeTimer, tasks]);

  const remainingSeconds = getRemainingSeconds();
  const totalDuration = activeTimer.duration;
  const progressValue = Math.min(100, Math.max(0, ((totalDuration - remainingSeconds) / totalDuration) * 100));

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handlePresetSelect = (minutes: number) => {
    if (activeTimer.status === 'running' || activeTimer.status === 'paused') return;
    setDuration(minutes * 60);
    resetTimer(minutes * 60);
  };

  const handleStartOrToggle = () => {
    if (activeTimer.status === 'idle') {
      startTimer();
    } else if (activeTimer.status === 'running') {
      pauseTimer();
    } else if (activeTimer.status === 'paused') {
      resumeTimer();
    }
  };

  const handleStopAndSave = () => {
    const linkedTask = tasks.find(t => t.id === activeTimer.linkedTaskId);
    stopTimer(true, linkedTask?.title);
  };

  // Analytics Metrics
  const todaySessions = getSessionsForDate(new Date());
  const todayMinutes = todaySessions.reduce((sum, s) => sum + s.actualMinutes, 0);
  const weekMinutes = getTotalFocusMinutes(7);
  const totalSessionsCount = sessions.length;
  const averageDuration = totalSessionsCount > 0 
    ? Math.round(sessions.reduce((sum, s) => sum + s.actualMinutes, 0) / totalSessionsCount) 
    : 0;

  const linkedTask = tasks.find(t => t.id === activeTimer.linkedTaskId);

  return (
    <PageShell 
      title="Focus" 
      subtitle="Eliminate distractions, time-box tasks, and enter deep flow"
      maxWidth="default"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start max-w-5xl mx-auto">
        
        {/* LEFT COLUMN: Focus Session & Statistics (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Main Focus Timer Card */}
          <Card className="overflow-hidden">
            {activeTimer.status === 'completed' ? (
              <div className="text-center py-10 px-6 animate-in fade-in zoom-in-95">
                <div className="w-14 h-14 bg-[var(--success-dim)] text-[var(--success)] rounded-full flex items-center justify-center mx-auto mb-4 check-pop">
                  <Check size={28} className="stroke-[3]" />
                </div>
                <h2 className="text-xl font-semibold text-[var(--text-primary)] mb-1">
                  Focus Session Completed!
                </h2>
                <p className="text-xs text-[var(--text-secondary)] mb-6 max-w-xs mx-auto">
                  You completed a {Math.round(totalDuration / 60)} minute focus session
                  {linkedTask ? ` on "${linkedTask.title}".` : '.'}
                </p>
                <Button onClick={() => resetTimer()} size="md" className="px-6">
                  Start Another Session
                </Button>
              </div>
            ) : (
              <div className="flex flex-col items-center p-6 sm:p-8">
                
                {/* Task Selector */}
                <div className="mb-6 w-full max-w-sm">
                  <select
                    value={activeTimer.linkedTaskId || ''}
                    onChange={(e) => setLinkedTaskId(e.target.value || null)}
                    disabled={activeTimer.status === 'running' || activeTimer.status === 'paused'}
                    className="w-full bg-[var(--surface-raised)] border border-[var(--border)] rounded-[var(--radius)] text-xs text-[var(--text-primary)] text-center py-2 px-3 outline-none focus:border-[var(--border-focus)] transition-colors cursor-pointer disabled:opacity-60 font-medium"
                  >
                    <option value="">🎯 Free Deep Work (No Task)</option>
                    {activeTasks.map(t => (
                      <option key={t.id} value={t.id}>
                        ✓ {t.title}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Minimalist Progress Ring Timer */}
                <div className="relative my-2 flex items-center justify-center">
                  <ProgressRing 
                    value={progressValue} 
                    size={240} 
                    strokeWidth={5} 
                    color="var(--accent)" 
                    trackColor="var(--border)"
                  >
                    <div className="flex flex-col items-center justify-center text-center select-none">
                      <span className="text-5xl font-light tracking-tight text-[var(--text-primary)] font-mono">
                        {formatTime(remainingSeconds)}
                      </span>
                      <span className={cn(
                        "text-[10px] font-semibold uppercase tracking-widest mt-2 px-2.5 py-0.5 rounded-full transition-colors",
                        activeTimer.status === 'running' && "bg-[var(--accent-dim)] text-[var(--accent)]",
                        activeTimer.status === 'paused' && "bg-[var(--warning-dim)] text-[var(--warning)]",
                        activeTimer.status === 'idle' && "text-[var(--text-tertiary)] bg-[var(--surface-raised)]"
                      )}>
                        {activeTimer.status === 'running' ? 'Focusing' : activeTimer.status === 'paused' ? 'Paused' : 'Ready'}
                      </span>
                    </div>
                  </ProgressRing>
                </div>

                {/* Duration Presets */}
                <div className="flex gap-2 my-6">
                  {FOCUS_PRESETS.map(preset => (
                    <button
                      key={preset.minutes}
                      onClick={() => handlePresetSelect(preset.minutes)}
                      disabled={activeTimer.status === 'running' || activeTimer.status === 'paused'}
                      className={cn(
                        "px-4 py-1.5 rounded-[var(--radius)] text-xs font-medium border transition-all duration-150 disabled:opacity-50",
                        totalDuration === preset.minutes * 60 
                          ? "bg-[var(--accent-dim)] border-[var(--accent)] text-[var(--accent)] font-semibold shadow-xs" 
                          : "bg-[var(--surface-raised)] border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                      )}
                    >
                      {preset.minutes}m
                    </button>
                  ))}
                </div>

                {/* Controls Row */}
                <div className="flex items-center gap-3 w-full max-w-xs">
                  {activeTimer.status === 'idle' ? (
                    <Button
                      size="md"
                      onClick={handleStartOrToggle}
                      className="w-full justify-center text-sm font-medium py-2.5"
                      icon={<Play size={15} className="fill-current" />}
                    >
                      Start Focus
                    </Button>
                  ) : (
                    <>
                      <Button
                        size="md"
                        onClick={handleStartOrToggle}
                        className="flex-1 justify-center text-sm font-medium py-2.5"
                        icon={activeTimer.status === 'running' ? <Pause size={15} /> : <Play size={15} className="fill-current" />}
                      >
                        {activeTimer.status === 'running' ? 'Pause' : 'Resume'}
                      </Button>
                      
                      <Button
                        variant="secondary"
                        size="md"
                        onClick={handleStopAndSave}
                        title="End and Record Session"
                        className="px-3 text-xs"
                        icon={<Square size={14} />}
                      >
                        Finish
                      </Button>

                      <Button
                        variant="ghost"
                        size="md"
                        onClick={() => resetTimer()}
                        title="Reset Timer"
                        className="px-2.5 text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
                        aria-label="Reset"
                      >
                        <RotateCcw size={15} />
                      </Button>
                    </>
                  )}
                </div>

              </div>
            )}
          </Card>

          {/* Focus Statistics Card */}
          <Card>
            <div className="p-4 sm:p-5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-4">
                Focus Statistics
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 bg-[var(--surface-raised)] rounded-[var(--radius)] text-center">
                  <p className="text-base font-semibold text-[var(--text-primary)]">
                    {Math.floor(todayMinutes / 60)}h {todayMinutes % 60}m
                  </p>
                  <p className="text-[10px] text-[var(--text-tertiary)] mt-0.5">Today's Focus</p>
                </div>
                <div className="p-3 bg-[var(--surface-raised)] rounded-[var(--radius)] text-center">
                  <p className="text-base font-semibold text-[var(--text-primary)]">
                    {Math.floor(weekMinutes / 60)}h {weekMinutes % 60}m
                  </p>
                  <p className="text-[10px] text-[var(--text-tertiary)] mt-0.5">This Week</p>
                </div>
                <div className="p-3 bg-[var(--surface-raised)] rounded-[var(--radius)] text-center">
                  <p className="text-base font-semibold text-[var(--text-primary)]">
                    {totalSessionsCount}
                  </p>
                  <p className="text-[10px] text-[var(--text-tertiary)] mt-0.5">Total Sessions</p>
                </div>
                <div className="p-3 bg-[var(--surface-raised)] rounded-[var(--radius)] text-center">
                  <p className="text-base font-semibold text-[var(--text-primary)]">
                    {averageDuration}m
                  </p>
                  <p className="text-[10px] text-[var(--text-tertiary)] mt-0.5">Avg Duration</p>
                </div>
              </div>
            </div>
          </Card>

        </div>

        {/* RIGHT COLUMN: Focus History (5 cols) */}
        <div className="lg:col-span-5">
          <Card className="h-full flex flex-col">
            <div className="p-4 sm:p-5 border-b border-[var(--border)] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <History size={15} className="text-[var(--accent)]" />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                  Focus History
                </h3>
              </div>
              <span className="text-[11px] text-[var(--text-tertiary)] font-medium">
                {sessions.length} recorded
              </span>
            </div>

            <div className="p-4 flex-1">
              {sessions.length === 0 ? (
                <div className="py-12 px-4 text-center">
                  <div className="w-10 h-10 rounded-full bg-[var(--surface-raised)] flex items-center justify-center text-[var(--text-tertiary)] mx-auto mb-3">
                    <Clock size={18} />
                  </div>
                  <p className="text-xs font-medium text-[var(--text-secondary)]">No focus sessions yet</p>
                  <p className="text-[11px] text-[var(--text-tertiary)] mt-1 max-w-[200px] mx-auto">
                    Start your first session to build momentum and track flow time.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[var(--border)] max-h-[480px] overflow-y-auto custom-scrollbar">
                  {sessions.map(session => {
                    const dateObj = parseISO(session.completedAt);
                    const isDateToday = isToday(dateObj);
                    const isDateYesterday = isYesterday(dateObj);
                    const dateLabel = isDateToday ? 'Today' : isDateYesterday ? 'Yesterday' : format(dateObj, 'MMM d');
                    const timeLabel = format(dateObj, 'h:mm a');

                    return (
                      <div 
                        key={session.id} 
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 py-3 sm:py-3 px-2.5 sm:px-2 hover:bg-[var(--surface-raised)] rounded-[var(--radius)] transition-colors"
                      >
                        {/* Left Info: Icon + Title & Timestamp */}
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <div className="w-7 h-7 rounded-full bg-[var(--accent-dim)] text-[var(--accent)] flex items-center justify-center shrink-0">
                            <Clock size={12} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between sm:justify-start gap-2">
                              <p className="text-xs font-medium text-[var(--text-primary)] truncate">
                                {session.taskTitle || 'Deep Work Session'}
                              </p>
                              {/* Status badge on mobile */}
                              <span className={cn(
                                "sm:hidden text-[9px] px-1.5 py-0.5 rounded-[var(--radius-sm)] font-medium uppercase shrink-0",
                                session.status === 'interrupted' 
                                  ? "bg-[var(--warning-dim)] text-[var(--warning)]" 
                                  : "bg-[var(--success-dim)] text-[var(--success)]"
                              )}>
                                {session.status || 'Completed'}
                              </span>
                            </div>
                            <div className="flex items-center justify-between sm:justify-start gap-2 mt-0.5">
                              <p className="text-[10px] text-[var(--text-tertiary)]">
                                {dateLabel} · {timeLabel}
                              </p>
                              {/* Duration on mobile */}
                              <span className="sm:hidden text-xs font-semibold text-[var(--text-primary)] font-mono shrink-0">
                                {session.actualMinutes}m
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Right Stats (Desktop only) */}
                        <div className="hidden sm:flex items-center gap-2.5 shrink-0">
                          <span className="text-xs font-semibold text-[var(--text-primary)] font-mono">
                            {session.actualMinutes}m
                          </span>
                          <span className={cn(
                            "text-[9px] px-1.5 py-0.5 rounded-[var(--radius-sm)] font-medium uppercase shrink-0",
                            session.status === 'interrupted' 
                              ? "bg-[var(--warning-dim)] text-[var(--warning)]" 
                              : "bg-[var(--success-dim)] text-[var(--success)]"
                          )}>
                            {session.status || 'Completed'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </Card>
        </div>

      </div>
    </PageShell>
  );
}
