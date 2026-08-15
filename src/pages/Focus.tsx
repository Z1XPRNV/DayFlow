import { useState, useEffect, useRef } from 'react';
import { PageShell } from '../components/layout/PageShell';
import { ProgressRing } from '../components/ui/ProgressRing';
import { Button } from '../components/ui/Button';
import { useFocusStore } from '../stores/useFocusStore';
import { useTaskStore } from '../stores/useTaskStore';
import { FOCUS_PRESETS } from '../lib/constants';
import { RotateCcw, Check } from 'lucide-react';
import { cn } from '../lib/utils';

type TimerState = 'idle' | 'running' | 'paused' | 'completed';

export default function Focus() {
  const [duration, setDuration] = useState(25 * 60);
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [timerState, setTimerState] = useState<TimerState>('idle');
  const [linkedTaskId, setLinkedTaskId] = useState('');
  
  const timerRef = useRef<number | null>(null);
  
  const addSession = useFocusStore(state => state.addSession);
  const getTasksForToday = useTaskStore(state => state.getTasksForToday);
  const tasks = getTasksForToday();
  
  const getSessionsForDate = useFocusStore(state => state.getSessionsForDate);
  const todaySessions = getSessionsForDate(new Date());
  const focusMinutesToday = todaySessions.reduce((acc, s) => acc + s.actualMinutes, 0);

  useEffect(() => {
    if (timerState === 'running') {
      timerRef.current = window.setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            clearInterval(timerRef.current!);
            setTimerState('completed');
            handleSessionComplete();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [timerState]);

  const handleSessionComplete = () => {
    addSession({
      id: Math.random().toString(36).substr(2, 9),
      duration: duration / 60,
      actualMinutes: duration / 60,
      linkedTaskId: linkedTaskId || null,
      linkedGoalId: null,
      completedAt: new Date().toISOString()
    });
  };

  const handlePresetClick = (minutes: number) => {
    if (timerState === 'running' || timerState === 'paused') return;
    setDuration(minutes * 60);
    setTimeLeft(minutes * 60);
    setTimerState('idle');
  };

  const toggleTimer = () => {
    if (timerState === 'idle' || timerState === 'paused') {
      setTimerState('running');
    } else if (timerState === 'running') {
      setTimerState('paused');
    }
  };

  const resetTimer = () => {
    setTimerState('idle');
    setTimeLeft(duration);
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const progressValue = ((duration - timeLeft) / duration) * 100;

  return (
    <PageShell title="Focus" subtitle="Deep work without distractions">
      <div className="flex flex-col items-center justify-center pt-12 pb-24 w-full max-w-sm mx-auto slide-up">
        
        {timerState === 'completed' ? (
          <div className="flex flex-col items-center text-center">
            <div className="w-16 h-16 bg-[var(--success)]/10 text-[var(--success)] rounded-full flex items-center justify-center mb-6">
              <Check size={32} />
            </div>
            <h2 className="text-2xl font-semibold text-[var(--text-primary)] mb-2 tracking-tight">Session Complete</h2>
            <p className="text-sm text-[var(--text-secondary)] mb-8">
              Great job! You stayed focused for {duration / 60} minutes.
            </p>
            <Button onClick={resetTimer} size="lg" className="px-8">
              New Session
            </Button>
          </div>
        ) : (
          <>
            {/* Timer Ring */}
            <div className="relative mb-10">
              <ProgressRing 
                value={progressValue} 
                size={240} 
                strokeWidth={4} 
                color="var(--accent)" 
                trackColor="var(--border)"
              >
                <div className="flex flex-col items-center">
                  <span className="text-6xl font-light tracking-tight text-[var(--text-primary)] font-mono -ml-2">
                    {formatTime(timeLeft)}
                  </span>
                  <span className="text-xs text-[var(--text-tertiary)] uppercase tracking-widest mt-2 font-medium">
                    {timerState === 'running' ? 'Focusing' : timerState === 'paused' ? 'Paused' : 'Ready'}
                  </span>
                </div>
              </ProgressRing>
            </div>

            {/* Task Linker */}
            <div className="mb-8 w-full">
              <select
                value={linkedTaskId}
                onChange={(e) => setLinkedTaskId(e.target.value)}
                disabled={timerState === 'running' || timerState === 'paused'}
                className="w-full bg-transparent border-b border-[var(--border)] text-sm text-[var(--text-primary)] text-center py-2 outline-none focus:border-[var(--border-focus)] transition-colors appearance-none cursor-pointer disabled:opacity-50"
              >
                <option value="" className="bg-[var(--surface)]">Focusing on: Free session</option>
                {tasks.map(t => (
                  <option key={t.id} value={t.id} className="bg-[var(--surface)]">
                    Focusing on: {t.title}
                  </option>
                ))}
              </select>
            </div>

            {/* Presets */}
            <div className="flex gap-3 mb-10">
              {FOCUS_PRESETS.map(preset => (
                <button
                  key={preset.minutes}
                  onClick={() => handlePresetClick(preset.minutes)}
                  disabled={timerState === 'running' || timerState === 'paused'}
                  className={cn(
                    "px-4 py-1.5 rounded-[var(--radius)] text-sm border transition-colors disabled:opacity-50",
                    duration === preset.minutes * 60 
                      ? "bg-[var(--accent-dim)] border-[var(--accent)] text-[var(--accent)]" 
                      : "bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                  )}
                >
                  {preset.minutes} min
                </button>
              ))}
            </div>

            {/* Controls */}
            <div className="flex items-center gap-4 w-full">
              {timerState === 'idle' ? (
                <Button
                  size="lg"
                  onClick={toggleTimer}
                  className="w-full justify-center text-sm font-medium"
                >
                  Start Session
                </Button>
              ) : (
                <>
                  <Button
                    size="lg"
                    onClick={toggleTimer}
                    className="flex-1 justify-center text-sm font-medium"
                  >
                    {timerState === 'running' ? 'Pause' : 'Resume'}
                  </Button>
                  <Button
                    variant="secondary"
                    size="lg"
                    onClick={resetTimer}
                    className="px-4"
                    aria-label="Stop"
                  >
                    <RotateCcw size={18} />
                  </Button>
                </>
              )}
            </div>
          </>
        )}

        {/* Today's Sessions List */}
        <div className="w-full mt-16 pt-8 border-t border-[var(--border)]">
          <h3 className="text-[11px] font-semibold uppercase tracking-widest text-[var(--text-tertiary)] mb-4">
            Today's Sessions ({focusMinutesToday}m total)
          </h3>
          
          {todaySessions.length === 0 ? (
            <p className="text-sm text-[var(--text-secondary)]">No sessions completed yet.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {todaySessions.map((session, i) => (
                <div key={session.id} className="flex justify-between items-center py-2 border-b border-[var(--border)] last:border-0">
                  <span className="text-sm text-[var(--text-secondary)]">
                    Session {todaySessions.length - i}
                  </span>
                  <span className="text-sm font-medium text-[var(--text-primary)]">
                    {session.actualMinutes} min
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </PageShell>
  );
}
