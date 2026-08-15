import React, { useState, useMemo } from 'react';
import { nanoid } from 'nanoid';
import { ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import { format, startOfWeek, addDays, subDays, isToday, parseISO, addWeeks, subWeeks } from 'date-fns';

import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { usePlannerStore } from '../stores/usePlannerStore';
import { TIME_BLOCK_CATEGORIES, PLANNER_START_HOUR, PLANNER_END_HOUR } from '../lib/constants';
import { cn } from '../lib/utils';
import type { TimeBlock, TimeBlockCategory } from '../types';

const HOUR_HEIGHT = 60;

export default function Planner() {
  const { timeBlocks, addTimeBlock, updateTimeBlock, deleteTimeBlock } = usePlannerStore();
  
  const [currentDate, setCurrentDate] = useState(new Date());
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  
  React.useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });
  
  const days = useMemo(() => {
    if (isMobile) return [currentDate];
    return Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  }, [currentDate, weekStart, isMobile]);

  const hours = Array.from(
    { length: PLANNER_END_HOUR - PLANNER_START_HOUR + 1 },
    (_, i) => PLANNER_START_HOUR + i
  );

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedBlock, setSelectedBlock] = useState<TimeBlock | null>(null);
  
  const [draftDate, setDraftDate] = useState('');
  const [draftStartHour, setDraftStartHour] = useState(9);

  const handlePrev = () => setCurrentDate(prev => isMobile ? subDays(prev, 1) : subWeeks(prev, 1));
  const handleNext = () => setCurrentDate(prev => isMobile ? addDays(prev, 1) : addWeeks(prev, 1));
  const handleToday = () => setCurrentDate(new Date());

  const handleSlotClick = (date: Date, hour: number) => {
    setDraftDate(format(date, 'yyyy-MM-dd'));
    setDraftStartHour(hour);
    setSelectedBlock(null);
    setIsModalOpen(true);
  };

  const handleBlockClick = (block: TimeBlock, e: React.MouseEvent) => {
    e.stopPropagation();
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
      return `${format(weekStart, 'MMM d')} - ${format(weekEnd, 'd, yyyy')}`;
    }
    return `${format(weekStart, 'MMM d')} - ${format(weekEnd, 'MMM d, yyyy')}`;
  };

  return (
    <div className="max-w-6xl mx-auto py-8 px-4 sm:px-6 flex flex-col h-screen">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
        <h1 className="text-xl font-semibold text-[var(--text-primary)]">Planner</h1>
        
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1">
            <Button variant="secondary" size="sm" onClick={handleToday} className="mr-2">Today</Button>
            <button 
              onClick={handlePrev} 
              className="h-7 w-7 flex items-center justify-center rounded-[var(--radius)] hover:bg-[var(--surface)] transition-colors text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-sm font-medium text-[var(--text-primary)] min-w-[130px] text-center">
              {formatHeaderDate()}
            </span>
            <button 
              onClick={handleNext} 
              className="h-7 w-7 flex items-center justify-center rounded-[var(--radius)] hover:bg-[var(--surface)] transition-colors text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <Button onClick={() => {
            setDraftDate(format(currentDate, 'yyyy-MM-dd'));
            setDraftStartHour(9);
            setSelectedBlock(null);
            setIsModalOpen(true);
          }}>
            Add Block
          </Button>
        </div>
      </div>

      <div className="flex-1 bg-[var(--surface)] rounded-[var(--radius-xl)] border border-[var(--border)] overflow-hidden flex flex-col min-h-[500px] h-[calc(100vh-180px)]">
        
        {/* Grid Header */}
        <div className="flex border-b border-[var(--border)] bg-[var(--bg-subtle)]">
          <div className="w-14 shrink-0" />
          {days.map(day => {
            const isDayToday = isToday(day);
            return (
              <div key={day.toISOString()} className="flex-1 py-2.5 text-center">
                <div className="text-[10px] font-semibold uppercase tracking-wide text-[var(--text-tertiary)] mb-1">
                  {format(day, 'EEE')}
                </div>
                <div className={cn(
                  "text-sm font-semibold mx-auto w-6 h-6 flex items-center justify-center rounded-full",
                  isDayToday ? "bg-[var(--accent)] text-white" : "text-[var(--text-primary)]"
                )}>
                  {format(day, 'd')}
                </div>
              </div>
            );
          })}
        </div>
        
        {/* Grid Body */}
        <div className="flex flex-1 overflow-y-auto custom-scrollbar relative">
          <div className="w-14 bg-[var(--bg-subtle)] border-r border-[var(--border)] shrink-0 pt-2 z-10">
            {hours.map(hour => (
              <div key={hour} className="relative text-right pr-2 text-[10px] text-[var(--text-tertiary)]" style={{ height: HOUR_HEIGHT }}>
                <span className="absolute -top-2.5 right-2">
                  {hour === 12 ? '12 PM' : hour > 12 ? `${hour - 12} PM` : `${hour} AM`}
                </span>
              </div>
            ))}
          </div>
          
          <div className="flex flex-1 relative bg-[var(--bg)]">
            {days.map((day, _i) => {
              const dayStr = format(day, 'yyyy-MM-dd');
              const dayBlocks = timeBlocks.filter(b => b.date === dayStr);
              const isDayToday = isToday(day);
              
              return (
                <div 
                  key={dayStr} 
                  className={cn(
                    "flex-1 relative border-l border-[var(--border)] first:border-l-0",
                    isDayToday && "bg-[var(--accent-dim)]/30"
                  )}
                >
                  {hours.map(hour => (
                    <div 
                      key={hour} 
                      className="border-b border-[var(--border)]/50 w-full hover:bg-[var(--surface-raised)] transition-colors cursor-pointer"
                      style={{ height: HOUR_HEIGHT }}
                      onClick={() => handleSlotClick(day, hour)}
                    />
                  ))}
                  
                  {dayBlocks.map(block => {
                    const [startH, startM] = block.startTime.split(':').map(Number);
                    const [endH, endM] = block.endTime.split(':').map(Number);
                    
                    const startOffset = (startH - PLANNER_START_HOUR) * HOUR_HEIGHT + (startM / 60) * HOUR_HEIGHT;
                    const durationHrs = (endH + endM/60) - (startH + startM/60);
                    const height = durationHrs * HOUR_HEIGHT;
                    
                    if (startOffset < 0 || height <= 0) return null;
                    
                    const theme = getCategoryTheme(block.category);
                    
                    return (
                      <div
                        key={block.id}
                        onClick={(e) => handleBlockClick(block, e)}
                        className="absolute left-1 right-1 rounded-[var(--radius-sm)] overflow-hidden cursor-pointer transition-all hover:ring-1 px-2 py-1.5 z-20 group border-l-2"
                        style={{
                          top: `${startOffset}px`,
                          height: `${height}px`,
                          backgroundColor: `${theme.color}1A`,
                          borderLeftColor: theme.color,
                          color: theme.color,
                        }}
                      >
                        <style>{`
                          .group:hover {
                            --tw-ring-color: ${theme.color};
                          }
                        `}</style>
                        <div className="text-xs font-medium truncate leading-tight">
                          {block.title}
                        </div>
                        {height >= 40 && (
                          <div className="text-[10px] opacity-80 mt-0.5 truncate">
                            {format(parseISO(`2000-01-01T${block.startTime}`), 'h:mm a')} - {format(parseISO(`2000-01-01T${block.endTime}`), 'h:mm a')}
                          </div>
                        )}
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
          onSave={(data: any) => {
            if (selectedBlock) {
              updateTimeBlock(selectedBlock.id, data);
            } else {
              addTimeBlock({
                id: nanoid(),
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
        title="Delete Time Block"
        message="Are you sure you want to delete this scheduled block?"
      />
    </div>
  );
}

function TimeBlockFormModal({ isOpen, onClose, initialData, draftDate, draftStartHour, onSave, onDelete }: any) {
  const [title, setTitle] = useState(initialData?.title || '');
  const [category, setCategory] = useState<TimeBlockCategory>(initialData?.category || 'deep-work');
  const [date, setDate] = useState(initialData?.date || draftDate);
  
  const defaultStartTime = `${draftStartHour.toString().padStart(2, '0')}:00`;
  const defaultEndTime = `${(draftStartHour + 1).toString().padStart(2, '0')}:00`;
  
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
      <form onSubmit={handleSubmit} className="flex flex-col gap-5 pt-2">
        <Input 
          label="Title" 
          value={title} 
          onChange={e => setTitle(e.target.value)} 
          placeholder="e.g. Deep Work: Coding"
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

        <div className="flex justify-between items-center pt-6 mt-2 border-t border-[var(--border)]">
          {initialData ? (
            <Button type="button" variant="ghost" className="!text-[var(--danger)] hover:bg-[var(--danger)]/10 px-2" onClick={onDelete}>
              <Trash2 className="h-4 w-4" />
            </Button>
          ) : (
            <div />
          )}
          <div className="flex gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
            <Button type="submit">Save</Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
