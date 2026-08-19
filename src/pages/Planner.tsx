import React, { useState, useMemo, useRef, useEffect } from 'react';
import { generateUUID } from '../lib/utils';
import { ChevronLeft, ChevronRight, Trash2, Check, Sparkles } from 'lucide-react';
import { format, startOfWeek, addDays, subDays, isToday, parseISO, addWeeks, subWeeks } from 'date-fns';

import { PageShell } from '../components/layout/PageShell';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { usePlannerStore } from '../stores/usePlannerStore';
import { useHabitStore } from '../stores/useHabitStore';
import { TIME_BLOCK_CATEGORIES, PLANNER_START_HOUR, PLANNER_END_HOUR } from '../lib/constants';
import { cn } from '../lib/utils';
import type { TimeBlock, TimeBlockCategory } from '../types';

const HOUR_HEIGHT = 64; // px per hour
const SNAP_MINUTES = 15; // 15-minute snapping

function timeToMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function minutesToTime(totalMins: number): string {
  const clamped = Math.max(PLANNER_START_HOUR * 60, Math.min((PLANNER_END_HOUR + 1) * 60, totalMins));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}

function formatDisplayTime(timeStr: string): string {
  try {
    return format(parseISO(`2000-01-01T${timeStr}`), 'h:mm a');
  } catch {
    return timeStr;
  }
}

interface DragState {
  type: 'move' | 'resize';
  blockId: string;
  originalBlock: TimeBlock;
  startY: number;
  startX: number;
  grabOffsetY: number;
  grabOffsetX: number;
  currentY: number;
  currentX: number;
  currentStartTime: string;
  currentEndTime: string;
  currentDate: string;
  durationMinutes: number;
}

export default function Planner() {
  const { 
    addTimeBlock, 
    updateTimeBlock, 
    deleteTimeBlock, 
    setHabitOverride, 
    deleteHabitOccurrence,
    getMergedBlocksForDate 
  } = usePlannerStore();
  
  const habits = useHabitStore(state => state.habits);
  const completions = useHabitStore(state => state.completions);
  const toggleCompletion = useHabitStore(state => state.toggleCompletion);

  const [currentDate, setCurrentDate] = useState(new Date());
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  
  const gridContainerRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });
  
  const days = useMemo(() => {
    if (isMobile) return [currentDate];
    return Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  }, [currentDate, weekStart, isMobile]);

  const hours = useMemo(() => {
    return Array.from(
      { length: PLANNER_END_HOUR - PLANNER_START_HOUR + 1 },
      (_, i) => PLANNER_START_HOUR + i
    );
  }, []);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedBlock, setSelectedBlock] = useState<TimeBlock | null>(null);
  
  const [draftDate, setDraftDate] = useState('');
  const [draftStartHour, setDraftStartHour] = useState(9);

  const handlePrev = () => setCurrentDate(prev => isMobile ? subDays(prev, 1) : subWeeks(prev, 1));
  const handleNext = () => setCurrentDate(prev => isMobile ? addDays(prev, 1) : addWeeks(prev, 1));
  const handleToday = () => setCurrentDate(new Date());

  const handleSlotClick = (date: Date, hour: number) => {
    if (dragState) return;
    setDraftDate(format(date, 'yyyy-MM-dd'));
    setDraftStartHour(hour);
    setSelectedBlock(null);
    setIsModalOpen(true);
  };

  const handleBlockClick = (block: TimeBlock, e: React.MouseEvent) => {
    e.stopPropagation();
    if (dragState) return;
    setSelectedBlock(block);
    setIsModalOpen(true);
  };

  const handleDelete = () => {
    if (selectedBlock) {
      if (selectedBlock.isHabit && selectedBlock.habitId) {
        deleteHabitOccurrence(selectedBlock.habitId, selectedBlock.date);
      } else {
        deleteTimeBlock(selectedBlock.id);
      }
      setIsModalOpen(false);
      setSelectedBlock(null);
    }
  };

  const getCategoryTheme = (categoryValue: string) => {
    return TIME_BLOCK_CATEGORIES.find(c => c.value === categoryValue) || TIME_BLOCK_CATEGORIES[0];
  };

  const formatHeaderDate = () => {
    if (isMobile) return format(currentDate, 'MMMM d, yyyy');
    const weekEnd = addDays(weekStart, 6);
    if (weekStart.getMonth() === weekEnd.getMonth()) {
      return `${format(weekStart, 'MMM d')} – ${format(weekEnd, 'd, yyyy')}`;
    }
    return `${format(weekStart, 'MMM d')} – ${format(weekEnd, 'MMM d, yyyy')}`;
  };

  const handleStartMove = (block: TimeBlock, e: React.PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();

    const blockEl = e.currentTarget as HTMLElement;
    const blockRect = blockEl.getBoundingClientRect();
    const grabOffsetY = e.clientY - blockRect.top;
    const grabOffsetX = e.clientX - blockRect.left;

    const startMins = timeToMinutes(block.startTime);
    const endMins = timeToMinutes(block.endTime);
    const duration = endMins - startMins;

    setDragState({
      type: 'move',
      blockId: block.id,
      originalBlock: { ...block },
      startY: e.clientY,
      startX: e.clientX,
      grabOffsetY,
      grabOffsetX,
      currentY: e.clientY,
      currentX: e.clientX,
      currentStartTime: block.startTime,
      currentEndTime: block.endTime,
      currentDate: block.date,
      durationMinutes: duration,
    });
  };

  const handleStartResize = (block: TimeBlock, e: React.PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();

    const blockEl = (e.currentTarget as HTMLElement).closest('.time-block') as HTMLElement || e.currentTarget as HTMLElement;
    const blockRect = blockEl.getBoundingClientRect();
    const grabOffsetY = e.clientY - blockRect.top;
    const grabOffsetX = e.clientX - blockRect.left;

    const startMins = timeToMinutes(block.startTime);
    const endMins = timeToMinutes(block.endTime);
    const duration = endMins - startMins;

    setDragState({
      type: 'resize',
      blockId: block.id,
      originalBlock: { ...block },
      startY: e.clientY,
      startX: e.clientX,
      grabOffsetY,
      grabOffsetX,
      currentY: e.clientY,
      currentX: e.clientX,
      currentStartTime: block.startTime,
      currentEndTime: block.endTime,
      currentDate: block.date,
      durationMinutes: duration,
    });
  };

  useEffect(() => {
    if (!dragState) return;

    const handlePointerMove = (e: PointerEvent) => {
      const scrollEl = scrollContainerRef.current;
      if (!scrollEl) return;

      const containerRect = scrollEl.getBoundingClientRect();
      const pointerContentY = (e.clientY - containerRect.top) + scrollEl.scrollTop;

      if (dragState.type === 'move') {
        const blockTopY = pointerContentY - dragState.grabOffsetY;
        const minutesFromStartHour = (blockTopY / HOUR_HEIGHT) * 60;
        const snappedMinutes = Math.round(minutesFromStartHour / SNAP_MINUTES) * SNAP_MINUTES;

        let newStartMins = PLANNER_START_HOUR * 60 + snappedMinutes;
        newStartMins = Math.max(
          PLANNER_START_HOUR * 60,
          Math.min((PLANNER_END_HOUR + 1) * 60 - dragState.durationMinutes, newStartMins)
        );
        const newEndMins = newStartMins + dragState.durationMinutes;

        let targetDate = dragState.originalBlock.date;
        if (!isMobile && gridContainerRef.current) {
          const gridRect = gridContainerRef.current.getBoundingClientRect();
          const pointerGridX = e.clientX - gridRect.left;
          const colWidth = gridRect.width / days.length;
          const colIndex = Math.max(0, Math.min(days.length - 1, Math.floor(pointerGridX / colWidth)));
          if (days[colIndex]) {
            targetDate = format(days[colIndex], 'yyyy-MM-dd');
          }
        }

        setDragState(prev => prev ? ({
          ...prev,
          currentY: e.clientY,
          currentX: e.clientX,
          currentStartTime: minutesToTime(newStartMins),
          currentEndTime: minutesToTime(newEndMins),
          currentDate: targetDate,
        }) : null);

      } else if (dragState.type === 'resize') {
        const startMins = timeToMinutes(dragState.originalBlock.startTime);
        const blockStartTopY = ((startMins - PLANNER_START_HOUR * 60) / 60) * HOUR_HEIGHT;
        const desiredHeightPx = Math.max(16, pointerContentY - blockStartTopY);
        const desiredDurationMins = (desiredHeightPx / HOUR_HEIGHT) * 60;
        const snappedDurationMins = Math.max(15, Math.round(desiredDurationMins / SNAP_MINUTES) * SNAP_MINUTES);

        const newEndMins = Math.min((PLANNER_END_HOUR + 1) * 60, startMins + snappedDurationMins);

        setDragState(prev => prev ? ({
          ...prev,
          currentY: e.clientY,
          currentX: e.clientX,
          currentEndTime: minutesToTime(newEndMins),
          durationMinutes: newEndMins - startMins,
        }) : null);
      }
    };

    const handlePointerUp = () => {
      if (dragState) {
        if (dragState.originalBlock.isHabit || dragState.blockId.startsWith('habit-')) {
          const habitId = dragState.originalBlock.habitId!;
          setHabitOverride({
            id: generateUUID(),
            habitId,
            date: dragState.currentDate,
            originalDate: dragState.originalBlock.date,
            startTime: dragState.currentStartTime,
            endTime: dragState.currentEndTime,
            createdAt: new Date().toISOString(),
          });
        } else {
          updateTimeBlock(dragState.blockId, {
            date: dragState.currentDate,
            startTime: dragState.currentStartTime,
            endTime: dragState.currentEndTime,
          });
        }
      }
      setDragState(null);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [dragState, days, isMobile, updateTimeBlock, setHabitOverride]);

  return (
    <PageShell
      title="Planner"
      subtitle="Time-block your day and organize your weekly schedule"
      actions={
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius)] p-0.5">
            <Button variant="ghost" size="sm" onClick={handleToday} className="h-7 text-xs px-2.5">
              Today
            </Button>
            <button 
              onClick={handlePrev} 
              className="h-7 w-7 flex items-center justify-center rounded-[var(--radius-sm)] hover:bg-[var(--surface-raised)] transition-colors text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              aria-label="Previous week"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-xs font-medium text-[var(--text-primary)] px-2 min-w-[130px] text-center select-none">
              {formatHeaderDate()}
            </span>
            <button 
              onClick={handleNext} 
              className="h-7 w-7 flex items-center justify-center rounded-[var(--radius-sm)] hover:bg-[var(--surface-raised)] transition-colors text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              aria-label="Next week"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <Button 
            size="sm" 
            onClick={() => {
              setSelectedBlock(null);
              setDraftDate(format(currentDate, 'yyyy-MM-dd'));
              setDraftStartHour(9);
              setIsModalOpen(true);
            }}
          >
            Add Block
          </Button>
        </div>
      }
    >
      <div 
        ref={scrollContainerRef}
        className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius-lg)] overflow-y-auto max-h-[calc(100vh-190px)] shadow-xs select-none relative custom-scrollbar"
      >
        <div className="sticky top-0 z-30 flex bg-[var(--surface)] border-b border-[var(--border)] shadow-xs">
          <div className="w-14 sm:w-16 border-r border-[var(--border)] shrink-0 bg-[var(--surface)]" />
          <div className="flex-1 flex">
            {days.map((day) => {
              const isDayToday = isToday(day);
              return (
                <div 
                  key={day.toISOString()} 
                  className={cn(
                    "flex-1 py-2.5 px-1 text-center border-r border-[var(--border)] last:border-r-0",
                    isDayToday && "bg-[var(--accent-dim)]/40"
                  )}
                >
                  <p className={cn(
                    "text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider",
                    isDayToday ? "text-[var(--accent)]" : "text-[var(--text-tertiary)]"
                  )}>
                    {format(day, 'EEE')}
                  </p>
                  <p className={cn(
                    "text-sm sm:text-base font-bold mt-0.5 inline-flex items-center justify-center h-6 w-6 sm:h-7 sm:w-7 rounded-full",
                    isDayToday ? "bg-[var(--accent)] text-white" : "text-[var(--text-primary)]"
                  )}>
                    {format(day, 'd')}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex relative">
          <div 
            className="w-14 sm:w-16 border-r border-[var(--border)] shrink-0 bg-[var(--surface)]/50 select-none"
            style={{ height: `${hours.length * HOUR_HEIGHT}px`, minHeight: '100%' }}
          >
            {hours.map((hour) => (
              <div 
                key={hour} 
                className="text-[10px] sm:text-[11px] font-medium text-[var(--text-tertiary)] text-right pr-2 sm:pr-3 -translate-y-2 shrink-0 select-none"
                style={{ height: `${HOUR_HEIGHT}px` }}
              >
                {hour === 12 ? '12 PM' : hour > 12 ? `${hour - 12} PM` : `${hour} AM`}
              </div>
            ))}
          </div>

          <div 
            ref={gridContainerRef} 
            className="flex-1 flex relative"
            style={{ height: `${hours.length * HOUR_HEIGHT}px`, minHeight: '100%' }}
          >
            {days.map((day) => {
              const dayStr = format(day, 'yyyy-MM-dd');
              
              const rawBlocks = getMergedBlocksForDate(day, habits);
              const dayBlocks = rawBlocks.filter(b => {
                if (dragState && dragState.blockId === b.id) {
                  return dragState.currentDate === dayStr;
                }
                return b.date === dayStr;
              });

              const isDayToday = isToday(day);
              
              return (
                <div 
                  key={dayStr} 
                  className={cn(
                    "flex-1 relative border-r border-[var(--border)] last:border-r-0 min-w-0 flex flex-col",
                    isDayToday && "bg-[var(--accent-dim)]/20"
                  )}
                  style={{ height: `${hours.length * HOUR_HEIGHT}px`, minHeight: '100%' }}
                >
                  {hours.map(hour => (
                    <div 
                      key={hour} 
                      className="border-b border-[var(--border)]/40 w-full hover:bg-[var(--surface-raised)]/60 transition-colors cursor-pointer shrink-0" 
                      style={{ height: `${HOUR_HEIGHT}px` }}
                      onClick={() => handleSlotClick(day, hour)}
                    />
                  ))}
                  
                  {dayBlocks.map(block => {
                    const isDraggingThis = dragState?.blockId === block.id;
                    const displayStartTime = isDraggingThis ? dragState.currentStartTime : block.startTime;
                    const displayEndTime = isDraggingThis ? dragState.currentEndTime : block.endTime;

                    const startMins = timeToMinutes(displayStartTime);
                    const endMins = timeToMinutes(displayEndTime);
                    
                    const startOffset = ((startMins - PLANNER_START_HOUR * 60) / 60) * HOUR_HEIGHT;
                    const durationHrs = (endMins - startMins) / 60;
                    const height = Math.max(20, durationHrs * HOUR_HEIGHT);
                    
                    if (startOffset < 0 || height <= 0) return null;
                    
                    const theme = getCategoryTheme(block.category);
                    const blockColor = block.isHabit ? (block.habitColor || '#6366f1') : theme.color;
                    const isHabitDone = block.isHabit && block.habitId && completions.some(c => c.habitId === block.habitId && c.date === block.date);
                    
                    return (
                      <div
                        key={block.id}
                        onPointerDown={(e) => handleStartMove(block, e)}
                        onClick={(e) => handleBlockClick(block, e)}
                        className={cn(
                          "time-block absolute left-1 right-1 rounded-[var(--radius-sm)] cursor-grab active:cursor-grabbing select-none transition-all px-2.5 py-1.5 z-20 group border-l-3 shadow-xs",
                          isDraggingThis ? "opacity-95 ring-2 ring-[var(--accent)] z-30 shadow-xl" : "hover:ring-1 hover:ring-[var(--border-focus)]",
                          block.isHabit && "border-dashed"
                        )}
                        style={{
                          top: `${startOffset}px`,
                          height: `${height}px`,
                          backgroundColor: `${blockColor}1E`,
                          borderLeftColor: blockColor,
                          color: blockColor,
                        }}
                      >
                        {isDraggingThis && (
                          <div className="absolute -top-7 left-0 right-0 bg-[var(--surface-raised)] border border-[var(--border-strong)] text-[var(--text-primary)] rounded-[var(--radius-sm)] py-0.5 px-2 text-[10px] font-semibold text-center shadow-lg pointer-events-none whitespace-nowrap z-40">
                            {formatDisplayTime(displayStartTime)} – {formatDisplayTime(displayEndTime)}
                            {dragState.type === 'resize' && ` (${Math.round((endMins - startMins) / 60 * 10) / 10}h)`}
                          </div>
                        )}

                        <div className="flex items-center justify-between gap-1">
                          <span className={cn(
                            "text-xs font-semibold truncate leading-tight flex items-center gap-1",
                            isHabitDone && "line-through opacity-75"
                          )}>
                            {isHabitDone && <Check size={11} className="stroke-[3] text-emerald-400 shrink-0" />}
                            {block.title}
                          </span>

                          {block.isHabit && (
                            <span className="text-[9px] uppercase font-bold tracking-wider px-1 py-0.5 rounded bg-[var(--surface-raised)] text-[var(--text-secondary)] shrink-0 border border-[var(--border)]">
                              Habit
                            </span>
                          )}
                        </div>
                        
                        {height >= 36 && (
                          <div className="text-[10px] opacity-80 mt-0.5 truncate font-medium flex items-center justify-between">
                            <span>{formatDisplayTime(displayStartTime)} – {formatDisplayTime(displayEndTime)}</span>
                            {block.isOverridden && (
                              <span className="text-[9px] italic opacity-75">Adjusted</span>
                            )}
                          </div>
                        )}

                        <div
                          onPointerDown={(e) => handleStartResize(block, e)}
                          className="absolute bottom-0 left-0 right-0 h-3 cursor-ns-resize flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white/15 rounded-b-[var(--radius-sm)]"
                          title="Drag to resize duration"
                        >
                          <div className="w-6 h-0.5 rounded-full bg-current opacity-60" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {isModalOpen && (
        <TimeBlockFormModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          initialData={selectedBlock}
          draftDate={draftDate}
          draftStartHour={draftStartHour}
          isHabit={selectedBlock?.isHabit}
          isHabitDone={selectedBlock?.isHabit && selectedBlock.habitId && completions.some(c => c.habitId === selectedBlock.habitId && c.date === selectedBlock.date)}
          onToggleHabitComplete={() => {
            if (selectedBlock?.habitId) {
              toggleCompletion(selectedBlock.habitId, selectedBlock.date);
            }
          }}
          onSave={(data: any) => {
            if (selectedBlock?.isHabit && selectedBlock.habitId) {
              setHabitOverride({
                id: generateUUID(),
                habitId: selectedBlock.habitId,
                date: data.date,
                originalDate: selectedBlock.date,
                startTime: data.startTime,
                endTime: data.endTime,
                createdAt: new Date().toISOString(),
              });
            } else if (selectedBlock) {
              updateTimeBlock(selectedBlock.id, data);
            } else {
              addTimeBlock({
                id: generateUUID(),
                createdAt: new Date().toISOString(),
                ...data
              } as TimeBlock);
            }
            setIsModalOpen(false);
          }}
          onDelete={() => setIsDeleteDialogOpen(true)}
        />
      )}

      <ConfirmDialog
        isOpen={isDeleteDialogOpen}
        onClose={() => setIsDeleteDialogOpen(false)}
        onConfirm={handleDelete}
        title={selectedBlock?.isHabit ? "Remove Habit Occurrence" : "Delete Scheduled Block"}
        message={
          selectedBlock?.isHabit 
            ? `Remove the occurrence of "${selectedBlock.title}" for ${selectedBlock.date}? The base habit schedule for other days will remain intact.`
            : "Are you sure you want to remove this time block from your calendar?"
        }
      />
    </PageShell>
  );
}

function TimeBlockFormModal({ 
  isOpen, 
  onClose, 
  initialData, 
  draftDate, 
  draftStartHour, 
  isHabit,
  isHabitDone,
  onToggleHabitComplete,
  onSave, 
  onDelete 
}: any) {
  const [title, setTitle] = useState(initialData?.title || '');
  const [category, setCategory] = useState<TimeBlockCategory>(initialData?.category || 'deep-work');
  const [date, setDate] = useState(initialData?.date || draftDate);
  
  const defaultStartTime = `${draftStartHour.toString().padStart(2, '0')}:00`;
  const defaultEndTime = `${Math.min(22, draftStartHour + 1).toString().padStart(2, '0')}:00`;
  
  const [startTime, setStartTime] = useState(initialData?.startTime || defaultStartTime);
  const [endTime, setEndTime] = useState(initialData?.endTime || defaultEndTime);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!date || !startTime || !endTime) return;
    if (!isHabit && !title.trim()) return;
    
    if (startTime >= endTime) {
      alert("End time must be after start time");
      return;
    }
    
    onSave({ title, category, date, startTime, endTime });
  };

  const categoryOptions = TIME_BLOCK_CATEGORIES.map(c => ({ value: c.value, label: c.label }));

  return (
    <Modal 
      isOpen={isOpen} 
      onClose={onClose} 
      title={isHabit ? "Habit Occurrence" : initialData ? "Edit Time Block" : "New Time Block"} 
      size="sm"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4 pt-1">
        {isHabit ? (
          <div className="p-3 bg-[var(--surface-raised)] rounded-[var(--radius)] border border-[var(--border)] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                <Sparkles size={14} className="text-[var(--accent)]" /> {initialData.title}
              </span>
              <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-[var(--accent-dim)] text-[var(--accent)]">
                Recurring Habit
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              Modifying this occurrence will only override this specific date ({date}). Other scheduled occurrences will stay at their default time.
            </p>
            
            <div className="pt-2 flex items-center justify-between border-t border-[var(--border)]">
              <span className="text-xs font-medium text-[var(--text-tertiary)]">Status for {format(parseISO(date), 'MMM d')}:</span>
              <button
                type="button"
                onClick={onToggleHabitComplete}
                className={cn(
                  "px-2.5 py-1 text-xs font-medium rounded-[var(--radius-sm)] border flex items-center gap-1 transition-colors",
                  isHabitDone 
                    ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-400" 
                    : "bg-[var(--surface)] border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                )}
              >
                <Check size={12} className={cn(isHabitDone ? "text-emerald-400" : "opacity-40")} />
                {isHabitDone ? 'Completed' : 'Mark Done'}
              </button>
            </div>
          </div>
        ) : (
          <>
            <Input 
              label="Block Title" 
              value={title} 
              onChange={e => setTitle(e.target.value)} 
              placeholder="e.g. Deep Work: Code Review"
              required
              autoFocus
            />
            
            <Select 
              label="Category" 
              value={category} 
              onChange={e => setCategory(e.target.value as TimeBlockCategory)}
              options={categoryOptions}
            />
          </>
        )}
        
        <Input 
          label="Date" 
          type="date"
          value={date} 
          onChange={e => setDate(e.target.value)} 
          required
        />
        
        <div className="grid grid-cols-2 gap-4">
          <Input 
            label="Start Time" 
            type="time"
            value={startTime} 
            onChange={e => setStartTime(e.target.value)} 
            required
          />
          <Input 
            label="End Time" 
            type="time"
            value={endTime} 
            onChange={e => setEndTime(e.target.value)} 
            required
          />
        </div>

        <div className="flex justify-between items-center pt-4 mt-2 border-t border-[var(--border)]">
          {initialData ? (
            <Button type="button" variant="danger" size="sm" onClick={onDelete} icon={<Trash2 size={14} />}>
              {isHabit ? "Remove Occurrence" : "Delete"}
            </Button>
          ) : (
            <div />
          )}
          <div className="flex gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={onClose}>Cancel</Button>
            <Button type="submit" size="sm">
              {isHabit ? "Save Override" : "Save Block"}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
