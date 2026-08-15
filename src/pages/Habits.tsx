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
  CalendarDays
} from 'lucide-react';
import { nanoid } from 'nanoid';
import { format, subDays, isSameDay } from 'date-fns';


import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';

import { useHabitStore } from '../stores/useHabitStore';
import { HABIT_FREQUENCIES, HABIT_ICONS, HABIT_COLORS, DAYS_SHORT } from '../lib/constants';
import type { HabitFrequency, HabitWithStats } from '../types';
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
    icon: 'Target',
    color: HABIT_COLORS[0],
    frequency: 'daily' as HabitFrequency,
    targetDays: [0, 1, 2, 3, 4, 5, 6],
  });

  const handleToggleToday = (id: string) => {
    const todayStr = new Date().toISOString().split('T')[0];
    toggleCompletion(id, todayStr);
  };

  const openAddModal = () => {
    setEditingHabit(null);
    setFormData({
      name: '',
      icon: 'Target',
      color: HABIT_COLORS[0],
      frequency: 'daily',
      targetDays: [0, 1, 2, 3, 4, 5, 6],
    });
    setIsModalOpen(true);
  };

  const openEditModal = (habit: HabitWithStats) => {
    setEditingHabit(habit);
    setFormData({
      name: habit.name,
      icon: habit.icon,
      color: habit.color,
      frequency: habit.frequency,
      targetDays: habit.targetDays,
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

  const handleSaveHabit = () => {
    if (!formData.name.trim()) return;

    if (editingHabit) {
      updateHabit(editingHabit.id, formData);
    } else {
      addHabit({
        id: nanoid(),
        ...formData,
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
    <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
        <div>
          <h1 className="text-xl font-semibold text-[var(--text-primary)]">Habits</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">Build consistent routines</p>
        </div>
        <Button onClick={openAddModal} icon={<Plus className="w-4 h-4" />}>
          Add Habit
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-8 py-3 mb-5 border-b border-[var(--border)]">
        <div>
          <p className="text-xl font-semibold text-[var(--text-primary)]">{totalHabits}</p>
          <p className="text-xs text-[var(--text-secondary)]">habits</p>
        </div>
        <div>
          <p className="text-xl font-semibold text-[var(--text-primary)]">{completedToday}</p>
          <p className="text-xs text-[var(--text-secondary)]">done today</p>
        </div>
        <div>
          <p className="text-xl font-semibold text-[var(--text-primary)]">{bestStreak}</p>
          <p className="text-xs text-[var(--text-secondary)]">best streak</p>
        </div>
      </div>

      {habitsWithStats.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <CalendarDays className="w-12 h-12 text-[var(--text-tertiary)] mb-4" />
          <p className="text-[var(--text-primary)] font-medium mb-1">No habits yet</p>
          <p className="text-sm text-[var(--text-secondary)] mb-6">Start building a new habit today.</p>
          <Button onClick={openAddModal}>Create Habit</Button>
        </div>
      ) : (
        <div className="divide-y divide-[var(--border)]">
          {habitsWithStats.map(habit => {
            const Icon = getIcon(habit.icon);
            return (
              <div 
                key={habit.id}
                className="flex items-center gap-4 py-3.5 group hover:bg-[var(--surface)] px-3 rounded-[var(--radius)] -mx-3 transition-colors cursor-pointer"
                onClick={() => setDetailHabit(habit)}
              >
                <div 
                  className="h-8 w-8 rounded-full flex items-center justify-center shrink-0"
                  style={{ backgroundColor: `${habit.color}26`, color: `${habit.color}B3` }}
                >
                  <Icon className="w-4 h-4" />
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-[var(--text-primary)] truncate">{habit.name}</p>
                    <button
                      className="opacity-0 group-hover:opacity-100 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-all p-1"
                      onClick={(e) => { e.stopPropagation(); openEditModal(habit); }}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-xs text-[var(--text-tertiary)] mt-0.5">
                    {habit.currentStreak > 0 ? `${habit.currentStreak} day streak` : "Start today"}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 hidden sm:flex px-4">
                  {habit.weeklyCompletions.map((completed, i) => (
                    <div key={i} className="flex flex-col items-center gap-1">
                      <span className="text-[9px] font-medium text-[var(--text-tertiary)]">
                        {DAYS_SHORT[i].charAt(0)}
                      </span>
                      <div 
                        className={cn(
                          "h-1.5 w-1.5 rounded-full transition-colors",
                          completed ? "bg-[var(--accent)]" : 
                          i === new Date().getDay() ? "border border-[var(--accent)] bg-transparent" : "bg-[var(--border-strong)]"
                        )}
                        style={completed ? { backgroundColor: habit.color || 'var(--accent)' } : {}}
                      />
                    </div>
                  ))}
                </div>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleToggleToday(habit.id);
                  }}
                  className={cn(
                    "shrink-0 flex items-center justify-center h-7 w-7 rounded-full border transition-colors",
                    habit.completedToday 
                      ? "bg-[var(--accent-dim)] border-[var(--accent)] text-[var(--accent)]" 
                      : "border-[var(--border-strong)] text-[var(--text-tertiary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  )}
                  style={habit.completedToday ? { backgroundColor: `${habit.color}1F`, borderColor: habit.color, color: habit.color } : {}}
                >
                  {habit.completedToday && <Check className="w-4 h-4" />}
                </button>
              </div>
            );
          })}
        </div>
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
            <div className="space-y-8 p-1">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-4">
                  <div 
                    className="w-12 h-12 rounded-full flex items-center justify-center shadow-sm"
                    style={{ backgroundColor: `${detailHabit.color}26`, color: detailHabit.color }}
                  >
                    <DetailIcon className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold text-[var(--text-primary)]">{detailHabit.name}</h2>
                    <p className="text-sm text-[var(--text-secondary)] capitalize">{detailHabit.frequency} Habit</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-[var(--border)] rounded-[var(--radius-lg)] overflow-hidden">
                <div className="bg-[var(--surface)] p-4 flex flex-col items-center justify-center text-center">
                  <Flame className="w-4 h-4 text-orange-400 mb-1" />
                  <span className="text-xl font-semibold text-[var(--text-primary)]">{detailHabit.currentStreak}</span>
                  <span className="text-[10px] uppercase tracking-wider text-[var(--text-tertiary)] mt-1">Current</span>
                </div>
                <div className="bg-[var(--surface)] p-4 flex flex-col items-center justify-center text-center">
                  <Trophy className="w-4 h-4 text-amber-400 mb-1" />
                  <span className="text-xl font-semibold text-[var(--text-primary)]">{detailHabit.bestStreak}</span>
                  <span className="text-[10px] uppercase tracking-wider text-[var(--text-tertiary)] mt-1">Best</span>
                </div>
                <div className="bg-[var(--surface)] p-4 flex flex-col items-center justify-center text-center">
                  <Target className="w-4 h-4 text-indigo-400 mb-1" />
                  <span className="text-xl font-semibold text-[var(--text-primary)]">
                    {Math.round(detailHabit.completionPercentage)}%
                  </span>
                  <span className="text-[10px] uppercase tracking-wider text-[var(--text-tertiary)] mt-1">Completion</span>
                </div>
                <div className="bg-[var(--surface)] p-4 flex flex-col items-center justify-center text-center">
                  <Activity className="w-4 h-4 text-emerald-400 mb-1" />
                  <span className="text-xl font-semibold text-[var(--text-primary)]">
                    {completions.filter(c => c.habitId === detailHabit.id).length}
                  </span>
                  <span className="text-[10px] uppercase tracking-wider text-[var(--text-tertiary)] mt-1">Total</span>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-[var(--text-secondary)] mb-4">Last 30 Days</h3>
                <div className="flex flex-wrap gap-2">
                  {last30Days.map((date, i) => {
                    const dateStr = format(date, 'yyyy-MM-dd');
                    const isCompleted = completions.some(c => c.habitId === detailHabit.id && c.date === dateStr);
                    const isToday = isSameDay(date, new Date());
                    
                    return (
                      <div 
                        key={i}
                        title={format(date, 'MMM d, yyyy')}
                        className={cn(
                          "w-4 h-4 rounded-sm transition-all",
                          isToday && "ring-1 ring-offset-1 ring-[var(--accent)] ring-offset-[var(--bg)]",
                          isCompleted ? "opacity-100" : "bg-[var(--surface-raised)]"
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
        size="md"
      >
        <div className="space-y-6 pt-2">
          <Input
            label="Habit Name"
            placeholder="e.g. Read 10 pages, Drink water..."
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            autoFocus
          />

          <div>
            <label className="text-xs font-semibold text-[var(--text-secondary)] uppercase block mb-3">Frequency</label>
            <div className="flex flex-wrap gap-2">
              {HABIT_FREQUENCIES.map(freq => (
                <button
                  key={freq.value}
                  type="button"
                  onClick={() => handleFrequencyChange(freq.value as HabitFrequency)}
                  className={cn(
                    "px-3 py-1.5 text-xs rounded-[var(--radius)] transition-colors border",
                    formData.frequency === freq.value 
                      ? "bg-[var(--accent-dim)] text-[var(--accent)] border-[var(--accent)]" 
                      : "bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                  )}
                >
                  {freq.label}
                </button>
              ))}
            </div>
          </div>

          {formData.frequency === 'custom' && (
            <div>
              <label className="text-xs font-semibold text-[var(--text-secondary)] uppercase block mb-3">Select Days</label>
              <div className="flex gap-2">
                {DAYS_SHORT.map((day, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => toggleTargetDay(i)}
                    className={cn(
                      "w-8 h-8 rounded-full text-xs font-medium transition-colors flex items-center justify-center",
                      formData.targetDays.includes(i)
                        ? "bg-[var(--accent)] text-white"
                        : "bg-[var(--surface)] text-[var(--text-secondary)] hover:bg-[var(--surface-raised)] hover:text-[var(--text-primary)]"
                    )}
                  >
                    {day.charAt(0)}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="text-xs font-semibold text-[var(--text-secondary)] uppercase block mb-3">Color</label>
            <div className="flex flex-wrap gap-2">
              {HABIT_COLORS.map(color => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setFormData({ ...formData, color })}
                  className={cn(
                    "w-6 h-6 rounded-full transition-all",
                    formData.color === color ? "ring-2 ring-offset-2 ring-[var(--accent)] ring-offset-[var(--bg)] scale-110" : "hover:scale-110"
                  )}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-[var(--text-secondary)] uppercase block mb-3">Icon</label>
            <div className="grid grid-cols-6 sm:grid-cols-8 gap-2 max-h-48 overflow-y-auto p-1 custom-scrollbar">
              {HABIT_ICONS.map(iconName => {
                const IconComponent = getIcon(iconName);
                return (
                  <button
                    key={iconName}
                    type="button"
                    onClick={() => setFormData({ ...formData, icon: iconName })}
                    className={cn(
                      "p-2 rounded-[var(--radius)] flex items-center justify-center transition-colors",
                      formData.icon === iconName 
                        ? "bg-[var(--accent-dim)] text-[var(--accent)]" 
                        : "text-[var(--text-secondary)] hover:bg-[var(--surface-raised)] hover:text-[var(--text-primary)]"
                    )}
                  >
                    <IconComponent className="w-5 h-5" />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between pt-6 mt-6 border-t border-[var(--border)]">
            {editingHabit ? (
              <Button variant="danger" onClick={() => setIsDeleteDialogOpen(true)} size="sm">
                Delete
              </Button>
            ) : (
              <div></div>
            )}
            
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => setIsModalOpen(false)}>Cancel</Button>
              <Button onClick={handleSaveHabit} disabled={!formData.name.trim()}>
                {editingHabit ? 'Save' : 'Create Habit'}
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
        message="Are you sure you want to delete this habit? All history will be lost."
      />
    </div>
  );
}
