import React, { useState, useMemo } from 'react';
import { 
  Plus, 
  Check,
  Activity, 
  Book, 
  Brain, 
  Coffee, 
  Dumbbell,
  Heart, 
  Leaf, 
  Moon, 
  Music, 
  Pencil,
  Activity as Run, 
  Smile, 
  Sun, 
  Target, 
  Timer,
  Trophy, 
  Zap, 
  Droplets, 
  Apple, 
  Flame,
  CalendarDays,
  Clock,
  Calendar
} from 'lucide-react';
import { generateUUID, formatTime } from '../lib/utils';
import { format, subDays, isSameDay, addDays, addMonths, addYears, parseISO } from 'date-fns';

import { PageShell } from '../components/layout/PageShell';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Toggle } from '../components/ui/Toggle';

import { useHabitStore } from '../stores/useHabitStore';
import { 
  HABIT_FREQUENCIES, 
  HABIT_ICONS, 
  HABIT_COLORS, 
  DAYS_SHORT, 
  HABIT_DURATION_PRESETS, 
  HABIT_SCHEDULE_DURATIONS 
} from '../lib/constants';
import type { HabitFrequency, HabitWithStats, HabitDurationPreset } from '../types';
import { cn } from '../lib/utils';

const IconMap: Record<string, React.ElementType> = {
  Activity, Book, Brain, Coffee, Dumbbell,
  Heart, Leaf, Moon, Music, Pencil,
  Run, Smile, Sun, Target, Timer,
  Trophy, Zap, Droplets, Apple, Flame
};

const getIcon = (name: string) => {
  return IconMap[name] || Target;
};

export default function Habits() {
  const { addHabit, updateHabit, deleteHabit, toggleCompletion, getHabitsWithStats, completions } = useHabitStore();
  
  const habitsWithStats = getHabitsWithStats();
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<HabitWithStats | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  
  const [detailHabit, setDetailHabit] = useState<HabitWithStats | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    icon: 'Target',
    color: HABIT_COLORS[0],
    frequency: 'daily' as HabitFrequency,
    targetDays: [0, 1, 2, 3, 4, 5, 6],
    startDate: format(new Date(), 'yyyy-MM-dd'),
    durationPreset: 'none' as HabitDurationPreset,
    endDate: '' as string,
    preferredTime: '19:00',
    durationMinutes: 45,
    addToPlanner: true,
  });

  const weekDates = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => subDays(new Date(), 6 - i));
  }, []);

  const handleToggleDate = (habitId: string, date: Date, e: React.MouseEvent) => {
    e.stopPropagation();
    const dateStr = format(date, 'yyyy-MM-dd');
    toggleCompletion(habitId, dateStr);
  };

  const openAddModal = () => {
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    setEditingHabit(null);
    setFormData({
      name: '',
      description: '',
      icon: 'Target',
      color: HABIT_COLORS[0],
      frequency: 'daily',
      targetDays: [0, 1, 2, 3, 4, 5, 6],
      startDate: todayStr,
      durationPreset: '30d',
      endDate: format(addDays(new Date(), 29), 'yyyy-MM-dd'),
      preferredTime: '19:00',
      durationMinutes: 45,
      addToPlanner: true,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (habit: HabitWithStats) => {
    setEditingHabit(habit);
    setFormData({
      name: habit.name,
      description: habit.description || '',
      icon: habit.icon,
      color: habit.color,
      frequency: habit.frequency,
      targetDays: habit.targetDays || [0, 1, 2, 3, 4, 5, 6],
      startDate: habit.startDate || (habit.createdAt ? habit.createdAt.split('T')[0] : format(new Date(), 'yyyy-MM-dd')),
      durationPreset: habit.durationPreset || (habit.endDate ? 'custom' : 'none'),
      endDate: habit.endDate || '',
      preferredTime: habit.preferredTime || '19:00',
      durationMinutes: habit.durationMinutes || 45,
      addToPlanner: habit.addToPlanner ?? (!!habit.preferredTime),
    });
    setDetailHabit(null);
    setIsModalOpen(true);
  };

  const handleFrequencyChange = (freq: HabitFrequency) => {
    let days = formData.targetDays;
    if (freq === 'daily') days = [0, 1, 2, 3, 4, 5, 6];
    else if (freq === 'weekdays') days = [1, 2, 3, 4, 5];
    else if (freq === 'weekends') days = [0, 6];
    setFormData({ ...formData, frequency: freq, targetDays: days });
  };

  const toggleTargetDay = (dayIndex: number) => {
    let newDays = [...formData.targetDays];
    if (newDays.includes(dayIndex)) {
      newDays = newDays.filter(d => d !== dayIndex);
    } else {
      newDays.push(dayIndex);
    }
    setFormData({ ...formData, targetDays: newDays, frequency: 'custom' });
  };

  const handleDurationPresetChange = (preset: HabitDurationPreset) => {
    const start = formData.startDate ? parseISO(formData.startDate) : new Date();
    let end: string | null = null;
    if (preset === '7d') end = format(addDays(start, 6), 'yyyy-MM-dd');
    else if (preset === '15d') end = format(addDays(start, 14), 'yyyy-MM-dd');
    else if (preset === '30d') end = format(addDays(start, 29), 'yyyy-MM-dd');
    else if (preset === '3m') end = format(addMonths(start, 3), 'yyyy-MM-dd');
    else if (preset === '1y') end = format(addYears(start, 1), 'yyyy-MM-dd');
    else if (preset === 'none') end = null;
    else if (preset === 'custom') end = formData.endDate || format(addDays(start, 30), 'yyyy-MM-dd');

    setFormData({ ...formData, durationPreset: preset, endDate: end || '' });
  };

  const handleStartDateChange = (newStartDate: string) => {
    if (!newStartDate) return;
    const start = parseISO(newStartDate);
    let end = formData.endDate;
    if (formData.durationPreset === '7d') end = format(addDays(start, 6), 'yyyy-MM-dd');
    else if (formData.durationPreset === '15d') end = format(addDays(start, 14), 'yyyy-MM-dd');
    else if (formData.durationPreset === '30d') end = format(addDays(start, 29), 'yyyy-MM-dd');
    else if (formData.durationPreset === '3m') end = format(addMonths(start, 3), 'yyyy-MM-dd');
    else if (formData.durationPreset === '1y') end = format(addYears(start, 1), 'yyyy-MM-dd');

    setFormData({ ...formData, startDate: newStartDate, endDate: end });
  };

  const handleSaveHabit = () => {
    if (!formData.name.trim()) return;

    const payload = {
      name: formData.name.trim(),
      description: formData.description.trim() || undefined,
      icon: formData.icon,
      color: formData.color,
      frequency: formData.frequency,
      targetDays: formData.targetDays,
      startDate: formData.startDate || format(new Date(), 'yyyy-MM-dd'),
      endDate: formData.durationPreset === 'none' ? null : (formData.endDate || null),
      durationPreset: formData.durationPreset,
      preferredTime: formData.preferredTime || null,
      durationMinutes: formData.durationMinutes || 45,
      addToPlanner: formData.addToPlanner,
    };

    if (editingHabit) {
      updateHabit(editingHabit.id, payload);
    } else {
      addHabit({
        id: generateUUID(),
        ...payload,
        createdAt: new Date().toISOString(),
      });
    }
    setIsModalOpen(false);
  };

  const handleDelete = () => {
    if (editingHabit) {
      deleteHabit(editingHabit.id);
      setIsDeleteDialogOpen(false);
      setIsModalOpen(false);
    }
  };
  
  const last30Days = useMemo(() => {
    const days = [];
    for (let i = 29; i >= 0; i--) {
      days.push(subDays(new Date(), i));
    }
    return days;
  }, []);

  const totalHabits = habitsWithStats.length;
  const completedToday = habitsWithStats.filter(h => h.completedToday).length;
  const bestStreak = habitsWithStats.length > 0 ? Math.max(...habitsWithStats.map(h => h.bestStreak)) : 0;

  return (
    <PageShell
      title="Habits"
      subtitle="Build and maintain consistent daily routines"
      actions={
        <Button onClick={openAddModal} size="sm" icon={<Plus className="w-4 h-4" />}>
          New Habit
        </Button>
      }
    >
      {/* Overview Metric Strip */}
      <div className="grid grid-cols-3 gap-px bg-[var(--border)] rounded-[var(--radius-lg)] overflow-hidden mb-6">
        <div className="bg-[var(--surface)] p-4">
          <p className="text-xl sm:text-2xl font-semibold text-[var(--text-primary)]">{totalHabits}</p>
          <p className="text-xs text-[var(--text-tertiary)] mt-1">Total Habits</p>
        </div>
        <div className="bg-[var(--surface)] p-4">
          <p className="text-xl sm:text-2xl font-semibold text-[var(--text-primary)]">{completedToday}/{totalHabits}</p>
          <p className="text-xs text-[var(--text-tertiary)] mt-1">Completed Today</p>
        </div>
        <div className="bg-[var(--surface)] p-4">
          <p className="text-xl sm:text-2xl font-semibold text-[var(--text-primary)] flex items-center gap-1">
            <Flame className="w-4 h-4 text-amber-400 inline" />
            {bestStreak}
            <span className="text-xs font-normal text-[var(--text-tertiary)]">days</span>
          </p>
          <p className="text-xs text-[var(--text-tertiary)] mt-1">Best Streak</p>
        </div>
      </div>

      {habitsWithStats.length === 0 ? (
        <Card className="py-20 text-center">
          <div className="flex flex-col items-center justify-center">
            <CalendarDays className="w-12 h-12 text-[var(--text-tertiary)] mb-4" />
            <p className="text-[var(--text-primary)] font-medium mb-1">No habits yet</p>
            <p className="text-sm text-[var(--text-secondary)] mb-6">Start building a new habit today.</p>
            <Button onClick={openAddModal}>Create Habit</Button>
          </div>
        </Card>
      ) : (
        <Card padding="none" className="overflow-hidden">
          <div className="divide-y divide-[var(--border)]">
            {habitsWithStats.map(habit => {
              const Icon = getIcon(habit.icon);
              return (
                <div 
                  key={habit.id}
                  className="flex flex-col md:flex-row md:items-center justify-between gap-3 md:gap-4 py-3.5 px-4 md:px-5 group hover:bg-[var(--surface-raised)] transition-colors cursor-pointer"
                  onClick={() => setDetailHabit(habit)}
                >
                  {/* Habit Header & Info */}
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    {/* Habit Icon */}
                    <div 
                      className="h-9 w-9 rounded-full flex items-center justify-center shrink-0 shadow-xs"
                      style={{ backgroundColor: `${habit.color}22`, color: habit.color }}
                    >
                      <Icon className="w-4.5 h-4.5" />
                    </div>
                    
                    {/* Habit Info */}
                    <div className="flex-1 min-w-0 pr-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-[var(--text-primary)] truncate">{habit.name}</p>
                        <button
                          className="opacity-0 group-hover:opacity-100 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-all p-1"
                          onClick={(e) => { e.stopPropagation(); openEditModal(habit); }}
                          title="Edit habit"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        <span className="text-xs text-[var(--text-tertiary)]">
                          {habit.currentStreak > 0 ? `${habit.currentStreak} day streak` : "Start today"}
                        </span>
                        <span className="text-[10px] text-[var(--text-tertiary)]">·</span>
                        <span className="text-[11px] text-[var(--text-tertiary)] capitalize">{habit.frequency}</span>
                        
                        {habit.addToPlanner && habit.preferredTime && (
                          <>
                            <span className="text-[10px] text-[var(--text-tertiary)]">·</span>
                            <span className="text-[11px] text-[var(--accent)] font-medium flex items-center gap-1">
                              <Clock size={11} /> {formatTime(habit.preferredTime)} ({habit.durationMinutes || 45}m)
                            </span>
                          </>
                        )}

                        {habit.endDate && (
                          <>
                            <span className="text-[10px] text-[var(--text-tertiary)]">·</span>
                            <span className="text-[10px] text-[var(--text-tertiary)]">
                              Until {format(parseISO(habit.endDate), 'MMM d')}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Big Today Toggle on Mobile (top-right next to habit name) */}
                    <button
                      onClick={(e) => handleToggleDate(habit.id, new Date(), e)}
                      title={habit.completedToday ? "Mark as incomplete" : "Complete for today"}
                      className={cn(
                        "md:hidden shrink-0 flex items-center justify-center h-8 w-8 rounded-full border transition-all duration-150 ml-auto",
                        habit.completedToday 
                          ? "border-transparent text-white check-pop shadow-xs" 
                          : "border-[var(--border-strong)] text-[var(--text-tertiary)] hover:border-[var(--accent)] hover:text-[var(--accent)] bg-[var(--surface)]"
                      )}
                      style={habit.completedToday ? { backgroundColor: habit.color || 'var(--accent)' } : {}}
                    >
                      <Check className={cn("w-4 h-4 transition-transform", habit.completedToday ? "scale-100" : "scale-75 opacity-40")} />
                    </button>
                  </div>

                  {/* 7-Day Interactive Dots */}
                  <div className="flex items-center justify-between md:justify-start gap-1 md:gap-1.5 shrink-0 pt-2.5 md:pt-0 border-t border-[var(--border)]/40 md:border-t-0 px-0.5 md:px-3">
                    {weekDates.map((date, i) => {
                      const dateStr = format(date, 'yyyy-MM-dd');
                      const isDone = completions.some(c => c.habitId === habit.id && c.date === dateStr);
                      const isDateToday = isSameDay(date, new Date());

                      return (
                        <button
                          key={i}
                          type="button"
                          onClick={(e) => handleToggleDate(habit.id, date, e)}
                          title={`${format(date, 'EEEE, MMM d')}: ${isDone ? 'Completed' : 'Incomplete'}`}
                          className="flex flex-col items-center gap-1 flex-1 md:flex-initial md:w-8 py-1 rounded-[var(--radius-sm)] hover:bg-[var(--surface)] transition-colors focus:outline-none"
                        >
                          <span className="text-[9px] font-medium text-[var(--text-tertiary)] uppercase">
                            {format(date, 'EEE').charAt(0)}
                          </span>
                          <div 
                            className={cn(
                              "w-3.5 h-3.5 rounded-full transition-all duration-150 flex items-center justify-center",
                              isDone ? "check-pop" : "",
                              !isDone && isDateToday ? "border-2 border-[var(--accent)] bg-transparent" : "",
                              !isDone && !isDateToday ? "bg-[var(--border-strong)]/60 hover:bg-[var(--text-tertiary)]" : ""
                            )}
                            style={isDone ? { backgroundColor: habit.color || 'var(--accent)' } : {}}
                          >
                            {isDone && <Check className="w-2.5 h-2.5 text-white stroke-[3]" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Big Today Toggle on Desktop (inline at end of row) */}
                  <button
                    onClick={(e) => handleToggleDate(habit.id, new Date(), e)}
                    title={habit.completedToday ? "Mark as incomplete" : "Complete for today"}
                    className={cn(
                      "hidden md:flex shrink-0 items-center justify-center h-8 w-8 rounded-full border transition-all duration-150 ml-1",
                      habit.completedToday 
                        ? "border-transparent text-white check-pop shadow-xs" 
                        : "border-[var(--border-strong)] text-[var(--text-tertiary)] hover:border-[var(--accent)] hover:text-[var(--accent)] bg-[var(--surface)]"
                    )}
                    style={habit.completedToday ? { backgroundColor: habit.color || 'var(--accent)' } : {}}
                  >
                    <Check className={cn("w-4 h-4 transition-transform", habit.completedToday ? "scale-100" : "scale-75 opacity-40")} />
                  </button>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Detail Modal */}
      <Modal
        isOpen={!!detailHabit}
        onClose={() => setDetailHabit(null)}
        title={detailHabit?.name || "Habit Details"}
        size="lg"
      >
        {detailHabit && (() => {
          const DetailIcon = getIcon(detailHabit.icon);
          return (
            <div className="space-y-6 pt-1">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-3.5">
                  <div 
                    className="w-11 h-11 rounded-full flex items-center justify-center shadow-xs"
                    style={{ backgroundColor: `${detailHabit.color}26`, color: detailHabit.color }}
                  >
                    <DetailIcon className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-[var(--text-primary)]">{detailHabit.name}</h2>
                    {detailHabit.description && (
                      <p className="text-xs text-[var(--text-secondary)] mt-0.5">{detailHabit.description}</p>
                    )}
                    <p className="text-xs text-[var(--text-tertiary)] capitalize mt-0.5">
                      {detailHabit.frequency} routine
                      {detailHabit.preferredTime && ` · ${formatTime(detailHabit.preferredTime)} (${detailHabit.durationMinutes || 45}m)`}
                      {detailHabit.addToPlanner && ' · In Planner'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-[var(--border)] rounded-[var(--radius-lg)] overflow-hidden">
                <div className="bg-[var(--surface)] p-3.5 flex flex-col items-center justify-center text-center">
                  <Flame className="w-4 h-4 text-orange-400 mb-1" />
                  <span className="text-xl font-semibold text-[var(--text-primary)]">{detailHabit.currentStreak}</span>
                  <span className="text-[10px] uppercase tracking-wider text-[var(--text-tertiary)] mt-1">Current Streak</span>
                </div>
                <div className="bg-[var(--surface)] p-3.5 flex flex-col items-center justify-center text-center">
                  <Trophy className="w-4 h-4 text-amber-400 mb-1" />
                  <span className="text-xl font-semibold text-[var(--text-primary)]">{detailHabit.bestStreak}</span>
                  <span className="text-[10px] uppercase tracking-wider text-[var(--text-tertiary)] mt-1">Best Streak</span>
                </div>
                <div className="bg-[var(--surface)] p-3.5 flex flex-col items-center justify-center text-center">
                  <Target className="w-4 h-4 text-indigo-400 mb-1" />
                  <span className="text-xl font-semibold text-[var(--text-primary)]">
                    {Math.round(detailHabit.completionPercentage)}%
                  </span>
                  <span className="text-[10px] uppercase tracking-wider text-[var(--text-tertiary)] mt-1">30-Day Rate</span>
                </div>
                <div className="bg-[var(--surface)] p-3.5 flex flex-col items-center justify-center text-center">
                  <Activity className="w-4 h-4 text-emerald-400 mb-1" />
                  <span className="text-xl font-semibold text-[var(--text-primary)]">
                    {completions.filter(c => c.habitId === detailHabit.id).length}
                  </span>
                  <span className="text-[10px] uppercase tracking-wider text-[var(--text-tertiary)] mt-1">Total Logs</span>
                </div>
              </div>

              {/* Active Period & Planner Summary */}
              <div className="bg-[var(--surface)] p-4 rounded-[var(--radius-lg)] border border-[var(--border)] space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-tertiary)]">Schedule Timeline:</span>
                  <span className="font-medium text-[var(--text-primary)]">
                    {detailHabit.startDate ? format(parseISO(detailHabit.startDate), 'MMM d, yyyy') : 'Indefinite'}
                    {detailHabit.endDate ? ` → ${format(parseISO(detailHabit.endDate), 'MMM d, yyyy')}` : ' (Ongoing)'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-tertiary)]">Preferred Time:</span>
                  <span className="font-medium text-[var(--text-primary)]">
                    {detailHabit.preferredTime ? `${formatTime(detailHabit.preferredTime)} (${detailHabit.durationMinutes || 45} mins)` : 'Unscheduled'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-tertiary)]">Planner Integration:</span>
                  <span className={cn("font-medium", detailHabit.addToPlanner ? "text-[var(--success)]" : "text-[var(--text-tertiary)]")}>
                    {detailHabit.addToPlanner ? 'Active (Auto-scheduled)' : 'Disabled'}
                  </span>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wider mb-3">Last 30 Days Activity</h3>
                <div className="flex flex-wrap gap-1.5 p-3 bg-[var(--surface)] rounded-[var(--radius-lg)] border border-[var(--border)]">
                  {last30Days.map((date, i) => {
                    const dateStr = format(date, 'yyyy-MM-dd');
                    const isCompleted = completions.some(c => c.habitId === detailHabit.id && c.date === dateStr);
                    const isToday = isSameDay(date, new Date());
                    
                    return (
                      <div 
                        key={i}
                        title={`${format(date, 'MMM d, yyyy')}: ${isCompleted ? 'Completed' : 'Missed'}`}
                        className={cn(
                          "w-4.5 h-4.5 rounded-xs transition-all",
                          isToday && "ring-1 ring-offset-1 ring-[var(--accent)] ring-offset-[var(--bg)]",
                          isCompleted ? "opacity-100" : "bg-[var(--surface-overlay)]"
                        )}
                        style={isCompleted ? { backgroundColor: detailHabit.color } : {}}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })()}
      </Modal>

      {/* Add/Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingHabit ? "Edit Habit" : "New Habit"}
        size="lg"
      >
        <div className="space-y-6 pt-1 max-h-[75vh] overflow-y-auto pr-1 custom-scrollbar">
          {/* Section 1: Basic Information */}
          <div className="space-y-4">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
              Habit Information
            </h3>
            
            <Input
              label="Habit Name"
              placeholder="e.g. Exercise, Morning Meditation, Read 20 pages..."
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              autoFocus
            />

            <Input
              label="Description (Optional)"
              placeholder="e.g. 45 mins workout at gym or home stretch"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium text-[var(--text-secondary)] mb-1.5 block">Icon</label>
                <div className="grid grid-cols-5 gap-1.5 max-h-32 overflow-y-auto p-1 bg-[var(--surface)] rounded-[var(--radius)] border border-[var(--border)] custom-scrollbar">
                  {HABIT_ICONS.map(iconName => {
                    const IconComponent = getIcon(iconName);
                    return (
                      <button
                        key={iconName}
                        type="button"
                        onClick={() => setFormData({ ...formData, icon: iconName })}
                        className={cn(
                          "p-1.5 rounded-[var(--radius-sm)] flex items-center justify-center transition-colors",
                          formData.icon === iconName 
                            ? "bg-[var(--accent-dim)] text-[var(--accent)] ring-1 ring-[var(--accent)]" 
                            : "text-[var(--text-secondary)] hover:bg-[var(--surface-raised)] hover:text-[var(--text-primary)]"
                        )}
                      >
                        <IconComponent className="w-4 h-4" />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-[var(--text-secondary)] mb-1.5 block">Color</label>
                <div className="flex flex-wrap gap-2 p-2 bg-[var(--surface)] rounded-[var(--radius)] border border-[var(--border)] items-center">
                  {HABIT_COLORS.map(color => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setFormData({ ...formData, color })}
                      className={cn(
                        "w-5 h-5 rounded-full transition-all",
                        formData.color === color ? "ring-2 ring-offset-2 ring-[var(--accent)] ring-offset-[var(--bg)] scale-110" : "hover:scale-105 opacity-80 hover:opacity-100"
                      )}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Frequency & Repeat Days */}
          <div className="space-y-3 pt-3 border-t border-[var(--border)]">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
              Repeat Schedule
            </h3>

            <div className="flex flex-wrap gap-2">
              {HABIT_FREQUENCIES.map(freq => (
                <button
                  key={freq.value}
                  type="button"
                  onClick={() => handleFrequencyChange(freq.value as HabitFrequency)}
                  className={cn(
                    "px-3 py-1.5 text-xs rounded-[var(--radius)] transition-colors border",
                    formData.frequency === freq.value 
                      ? "bg-[var(--accent-dim)] text-[var(--accent)] border-[var(--accent)] font-medium" 
                      : "bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                  )}
                >
                  {freq.label}
                </button>
              ))}
            </div>

            {formData.frequency === 'custom' && (
              <div className="pt-2">
                <label className="text-xs font-medium text-[var(--text-secondary)] mb-1.5 block">Choose Target Days</label>
                <div className="flex gap-2">
                  {DAYS_SHORT.map((day, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => toggleTargetDay(i)}
                      className={cn(
                        "w-8 h-8 rounded-full text-xs font-medium transition-colors flex items-center justify-center border",
                        formData.targetDays.includes(i)
                          ? "bg-[var(--accent)] border-[var(--accent)] text-white"
                          : "bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--surface-raised)] hover:text-[var(--text-primary)]"
                      )}
                    >
                      {day.charAt(0)}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Section 3: Active Period / Duration Presets */}
          <div className="space-y-3 pt-3 border-t border-[var(--border)]">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
              Active Period & Duration
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-[var(--text-secondary)] mb-1.5 block">Start Date</label>
                <input
                  type="date"
                  value={formData.startDate}
                  onChange={(e) => handleStartDateChange(e.target.value)}
                  className="w-full bg-[var(--surface)] border border-[var(--border-strong)] rounded-[var(--radius)] px-3 py-1.5 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-focus)] transition-colors"
                />
              </div>

              {formData.durationPreset === 'custom' && (
                <div>
                  <label className="text-xs font-medium text-[var(--text-secondary)] mb-1.5 block">End Date</label>
                  <input
                    type="date"
                    value={formData.endDate}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                    className="w-full bg-[var(--surface)] border border-[var(--border-strong)] rounded-[var(--radius)] px-3 py-1.5 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-focus)] transition-colors"
                  />
                </div>
              )}
            </div>

            <div>
              <label className="text-xs font-medium text-[var(--text-secondary)] mb-1.5 block">Duration Preset</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {HABIT_DURATION_PRESETS.map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => handleDurationPresetChange(preset.value)}
                    className={cn(
                      "px-2.5 py-1.5 text-xs rounded-[var(--radius)] transition-colors border text-center truncate",
                      formData.durationPreset === preset.value
                        ? "bg-[var(--accent-dim)] text-[var(--accent)] border-[var(--accent)] font-medium"
                        : "bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                    )}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-[var(--text-tertiary)] mt-1.5">
                {formData.durationPreset === 'none' 
                  ? 'Habit continues indefinitely.'
                  : formData.endDate 
                    ? `Active from ${formData.startDate} to ${formData.endDate}`
                    : 'Select a duration preset or custom end date.'}
              </p>
            </div>
          </div>

          {/* Section 4: Time Scheduling & Planner Integration */}
          <div className="space-y-4 pt-3 border-t border-[var(--border)]">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                  Planner Integration
                </h3>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  Automatically show scheduled habit blocks on your weekly Planner timeline.
                </p>
              </div>
              <Toggle
                checked={formData.addToPlanner}
                onChange={(checked) => setFormData({ ...formData, addToPlanner: checked })}
              />
            </div>

            {formData.addToPlanner && (
              <div className="p-3.5 bg-[var(--surface)] rounded-[var(--radius-lg)] border border-[var(--border)] space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-[var(--text-secondary)] mb-1.5 flex items-center gap-1">
                      <Clock size={13} className="text-[var(--accent)]" /> Start Time
                    </label>
                    <input
                      type="time"
                      value={formData.preferredTime}
                      onChange={(e) => setFormData({ ...formData, preferredTime: e.target.value })}
                      className="w-full bg-[var(--bg)] border border-[var(--border-strong)] rounded-[var(--radius)] px-3 py-1.5 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-focus)] transition-colors"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-medium text-[var(--text-secondary)] mb-1.5 block">
                      Duration
                    </label>
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-1">
                      {HABIT_SCHEDULE_DURATIONS.map((dur) => (
                        <button
                          key={dur.value}
                          type="button"
                          onClick={() => setFormData({ ...formData, durationMinutes: dur.value })}
                          className={cn(
                            "py-1 text-[11px] rounded-[var(--radius-sm)] border text-center transition-colors",
                            formData.durationMinutes === dur.value
                              ? "bg-[var(--accent-dim)] text-[var(--accent)] border-[var(--accent)] font-medium"
                              : "bg-[var(--bg)] border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                          )}
                        >
                          {dur.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-[11px] text-[var(--text-tertiary)] bg-[var(--bg)] p-2.5 rounded-[var(--radius)] border border-[var(--border)]">
                  <Calendar size={13} className="text-[var(--accent)] shrink-0" />
                  <span>
                    Scheduled at <strong>{formatTime(formData.preferredTime || '19:00')}</strong> for <strong>{formData.durationMinutes} minutes</strong> on active repeat days.
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Modal Actions */}
          <div className="flex items-center justify-between pt-4 mt-2 border-t border-[var(--border)]">
            {editingHabit ? (
              <Button variant="danger" onClick={() => setIsDeleteDialogOpen(true)} size="sm">
                Delete
              </Button>
            ) : (
              <div />
            )}
            
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => setIsModalOpen(false)} size="sm">Cancel</Button>
              <Button onClick={handleSaveHabit} disabled={!formData.name.trim()} size="sm">
                {editingHabit ? 'Save Changes' : 'Create Habit'}
              </Button>
            </div>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={isDeleteDialogOpen}
        onClose={() => setIsDeleteDialogOpen(false)}
        onConfirm={handleDelete}
        title="Delete Habit"
        message="Are you sure you want to delete this habit? All recorded history will be permanently deleted."
      />
    </PageShell>
  );
}
