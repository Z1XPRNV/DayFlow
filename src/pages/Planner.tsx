import { useState, useMemo, useRef, useEffect } from 'react';
import { generateUUID } from '../lib/utils';
import { ChevronLeft, ChevronRight, Plus, Trash2, Clock } from 'lucide-react';
import { format, startOfWeek, addDays, subDays, isToday, parseISO, addWeeks, subWeeks } from 'date-fns';

import { PageShell } from '../components/layout/PageShell';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { usePlannerStore } from '../stores/usePlannerStore';
import { TIME_BLOCK_CATEGORIES, PLANNER_START_HOUR, PLANNER_END_HOUR } from '../lib/constants';
import { cn } from '../lib/utils';
import type { TimeBlock, TimeBlockCategory } from '../types';

const HOUR_HEIGHT = 64; // px per hour
const SNAP_MINUTES = 15; // 15-minute snapping

function timeToMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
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
  const { timeBlocks, addTimeBlock, updateTimeBlock, deleteTimeBlock } = usePlannerStore();
  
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
      deleteTimeBlock(selectedBlock.id);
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

  // --- Drag and Resize Pointer Handlers ---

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
        // Compute the block's top position directly from cursor and grab offset
        const blockTopY = pointerContentY - dragState.grabOffsetY;
        const minutesFromStartHour = (blockTopY / HOUR_HEIGHT) * 60;
        const snappedMinutes = Math.round(minutesFromStartHour / SNAP_MINUTES) * SNAP_MINUTES;

        let newStartMins = PLANNER_START_HOUR * 60 + snappedMinutes;
        // Clamp within planner limits
        newStartMins = Math.max(
          PLANNER_START_HOUR * 60,
          Math.min((PLANNER_END_HOUR + 1) * 60 - dragState.durationMinutes, newStartMins)
        );
        const newEndMins = newStartMins + dragState.durationMinutes;

        // Calculate horizontal date shift based on column under cursor
        let targetDate = dragState.originalBlock.date;
        if (!isMobile) {
          const colAreaWidth = containerRect.width - 56; // 56px time gutter
          const colWidth = colAreaWidth / days.length;
          const pointerXInCols = (e.clientX - containerRect.left) - 56;
          const targetDayIdx = Math.max(0, Math.min(days.length - 1, Math.floor(pointerXInCols / colWidth)));
          if (days[targetDayIdx]) {
            targetDate = format(days[targetDayIdx], 'yyyy-MM-dd');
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
        updateTimeBlock(dragState.blockId, {
          date: dragState.currentDate,
          startTime: dragState.currentStartTime,
          endTime: dragState.currentEndTime,
        });
      }
      setDragState(null);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [dragState, days, isMobile, updateTimeBlock]);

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
            onClick={() => {
              setDraftDate(format(currentDate, 'yyyy-MM-dd'));
              setDraftStartHour(9);
              setSelectedBlock(null);
              setIsModalOpen(true);
            }}
            size="sm"
            icon={<Plus size={16} />}
          >
            Add Block
          </Button>
        </div>
      }
    >
      {/* Calendar Grid Container */}
      <div 
        ref={gridContainerRef}
        className="bg-[var(--surface)] rounded-[var(--radius-lg)] border border-[var(--border)] overflow-hidden flex flex-col min-h-[580px] h-[calc(100vh-210px)] select-none"
      >
        {/* Grid Day Headers */}
        <div className="flex border-b border-[var(--border)] bg-[var(--bg-subtle)] shrink-0">
          <div className="w-14 shrink-0 flex items-center justify-center border-r border-[var(--border)]">
            <Clock size={13} className="text-[var(--text-tertiary)]" />
          </div>
          {days.map(day => {
            const isDayToday = isToday(day);
            return (
              <div 
                key={day.toISOString()} 
                className={cn(
                  "flex-1 py-2.5 px-1 text-center border-r border-[var(--border)] last:border-r-0 transition-colors",
                  isDayToday && "bg-[var(--accent-dim)]/15"
                )}
              >
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)] mb-0.5">
                  {format(day, 'EEE')}
                </div>
                <div className={cn(
                  "text-sm font-semibold mx-auto w-6 h-6 flex items-center justify-center rounded-full transition-colors",
                  isDayToday ? "bg-[var(--accent)] text-white shadow-xs" : "text-[var(--text-primary)]"
                )}>
                  {format(day, 'd')}
                </div>
              </div>
            );
          })}
        </div>
        
        {/* Scrollable Time Grid */}
        <div ref={scrollContainerRef} className="flex flex-1 overflow-y-auto custom-scrollbar relative bg-[var(--bg)]">
          {/* Time Gutter */}
          <div 
            className="w-14 bg-[var(--bg-subtle)] border-r border-[var(--border)] shrink-0 pt-0 z-10 select-none"
            style={{ height: `${hours.length * HOUR_HEIGHT}px`, minHeight: '100%' }}
          >
            {hours.map(hour => (
              <div 
                key={hour} 
                className="relative text-right pr-2.5 text-[10px] font-medium text-[var(--text-tertiary)] shrink-0 select-none" 
                style={{ height: `${HOUR_HEIGHT}px` }}
              >
                <span className="absolute -top-2 right-2">
                  {hour === 12 ? '12 PM' : hour > 12 ? `${hour - 12} PM` : `${hour} AM`}
                </span>
              </div>
            ))}
          </div>
          
          {/* Day Columns */}
          <div 
            className="flex flex-1 relative bg-[var(--bg)]"
            style={{ height: `${hours.length * HOUR_HEIGHT}px`, minHeight: '100%' }}
          >
            {days.map((day) => {
              const dayStr = format(day, 'yyyy-MM-dd');
              
              // Filter blocks belonging to this day, accounting for active drag relocation
              const dayBlocks = timeBlocks.filter(b => {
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
                  {/* Hour Slot Background Click Targets */}
                  {hours.map(hour => (
                    <div 
                      key={hour} 
                      className="border-b border-[var(--border)]/40 w-full hover:bg-[var(--surface-raised)]/60 transition-colors cursor-pointer shrink-0" 
                      style={{ height: `${HOUR_HEIGHT}px` }}
                      onClick={() => handleSlotClick(day, hour)}
                    />
                  ))}
                  
                  {/* Rendered Time Blocks */}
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
                    
                    return (
                      <div
                        key={block.id}
                        onPointerDown={(e) => handleStartMove(block, e)}
                        onClick={(e) => handleBlockClick(block, e)}
                        className={cn(
                          "time-block absolute left-1 right-1 rounded-[var(--radius-sm)] cursor-grab active:cursor-grabbing select-none transition-all px-2.5 py-1.5 z-20 group border-l-3 shadow-xs",
                          isDraggingThis ? "opacity-95 ring-2 ring-[var(--accent)] z-30 shadow-xl" : "hover:ring-1"
                        )}
                        style={{
                          top: `${startOffset}px`,
                          height: `${height}px`,
                          backgroundColor: `${theme.color}1E`,
                          borderLeftColor: theme.color,
                          color: theme.color,
                        }}
                      >
                        {/* Live Tooltip while dragging/resizing */}
                        {isDraggingThis && (
                          <div className="absolute -top-7 left-0 right-0 bg-[var(--surface-raised)] border border-[var(--border-strong)] text-[var(--text-primary)] rounded-[var(--radius-sm)] py-0.5 px-2 text-[10px] font-semibold text-center shadow-lg pointer-events-none whitespace-nowrap z-40">
                            {formatDisplayTime(displayStartTime)} – {formatDisplayTime(displayEndTime)}
                            {dragState.type === 'resize' && ` (${Math.round((endMins - startMins) / 60 * 10) / 10}h)`}
                          </div>
                        )}

                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-semibold truncate leading-tight">
                            {block.title}
                          </span>
                        </div>
                        
                        {height >= 36 && (
                          <div className="text-[10px] opacity-80 mt-0.5 truncate font-medium">
                            {formatDisplayTime(displayStartTime)} – {formatDisplayTime(displayEndTime)}
                          </div>
                        )}

                        {/* Bottom Resize Handle */}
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

      {/* Time Block Form Modal */}
      {isModalOpen && (
        <TimeBlockFormModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          initialData={selectedBlock}
          draftDate={draftDate}
          draftStartHour={draftStartHour}
          onSave={(data: any) => {
            if (selectedBlock) {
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

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={isDeleteDialogOpen}
        onClose={() => setIsDeleteDialogOpen(false)}
        onConfirm={handleDelete}
        title="Delete Scheduled Block"
        message="Are you sure you want to remove this time block from your calendar?"
      />
    </PageShell>
  );
}

function TimeBlockFormModal({ isOpen, onClose, initialData, draftDate, draftStartHour, onSave, onDelete }: any) {
  const [title, setTitle] = useState(initialData?.title || '');
  const [category, setCategory] = useState<TimeBlockCategory>(initialData?.category || 'deep-work');
  const [date, setDate] = useState(initialData?.date || draftDate);
  
  const defaultStartTime = `${draftStartHour.toString().padStart(2, '0')}:00`;
  const defaultEndTime = `${Math.min(22, draftStartHour + 1).toString().padStart(2, '0')}:00`;
  
  const [startTime, setStartTime] = useState(initialData?.startTime || defaultStartTime);
  const [endTime, setEndTime] = useState(initialData?.endTime || defaultEndTime);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !date || !startTime || !endTime) return;
    
    if (startTime >= endTime) {
      alert("End time must be after start time");
      return;
    }
    
    onSave({ title, category, date, startTime, endTime });
  };

  const categoryOptions = TIME_BLOCK_CATEGORIES.map(c => ({ value: c.value, label: c.label }));

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={initialData ? "Edit Time Block" : "New Time Block"} size="sm">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4 pt-1">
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
              Delete
            </Button>
          ) : (
            <div />
          )}
          <div className="flex gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={onClose}>Cancel</Button>
            <Button type="submit" size="sm">Save Block</Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
