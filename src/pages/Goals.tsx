import React, { useState } from 'react';
import { nanoid } from 'nanoid';
import { Plus, Target, Trash2, Calendar, Check } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { Input } from '../components/ui/Input';
import { Textarea } from '../components/ui/Textarea';
import { Select } from '../components/ui/Select';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { useGoalStore } from '../stores/useGoalStore';
import { GOAL_CATEGORIES, GOAL_STATUSES } from '../lib/constants';
import { getDaysRemaining, formatDate, getGoalProgress } from '../lib/utils';
import type { Goal, GoalStatus, GoalCategory, Milestone } from '../types';
import { cn } from '../lib/utils';

export default function Goals() {
  const { goals, addGoal, updateGoal, deleteGoal, toggleMilestone } = useGoalStore();
  const [activeTab, setActiveTab] = useState<GoalStatus>('active');
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  
  const [selectedGoal, setSelectedGoal] = useState<Goal | null>(null);
  
  const filteredGoals = goals.filter(g => g.status === activeTab);

  const handleOpenDetail = (goal: Goal) => {
    setSelectedGoal(goal);
    setIsDetailOpen(true);
  };

  const handleDelete = () => {
    if (selectedGoal) {
      deleteGoal(selectedGoal.id);
      setIsDetailOpen(false);
      setSelectedGoal(null);
    }
  };

  const getCategoryColor = (value: string) => {
    return GOAL_CATEGORIES.find(c => c.value === value)?.color || '#6366f1';
  };
  
  const getCategoryLabel = (value: string) => {
    return GOAL_CATEGORIES.find(c => c.value === value)?.label || value;
  };

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
        <h1 className="text-xl font-semibold text-[var(--text-primary)]">Goals</h1>
        <Button onClick={() => { setSelectedGoal(null); setIsModalOpen(true); }} icon={<Plus className="w-4 h-4" />}>
          Add Goal
        </Button>
      </div>

      <div className="flex gap-1 mb-6">
        {GOAL_STATUSES.map(status => (
          <button
            key={status.value}
            onClick={() => setActiveTab(status.value)}
            className={cn(
              "px-3 py-1.5 text-sm rounded-[var(--radius)] transition-colors",
              activeTab === status.value
                ? "bg-[var(--surface-raised)] text-[var(--text-primary)] font-medium"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            )}
          >
            {status.label}
          </button>
        ))}
      </div>

      {filteredGoals.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Target className="w-12 h-12 text-[var(--text-tertiary)] mb-4" />
          <p className="text-[var(--text-primary)] font-medium mb-1">No {activeTab} goals</p>
          <p className="text-sm text-[var(--text-secondary)] mb-6">
            {activeTab === 'active' ? "Break down your big dreams into actionable milestones." : `You don't have any ${activeTab} goals right now.`}
          </p>
          {activeTab === 'active' && (
            <Button onClick={() => { setSelectedGoal(null); setIsModalOpen(true); }}>
              Create First Goal
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {filteredGoals.map(goal => {
            const progress = getGoalProgress(goal.milestones);
            const daysLeft = getDaysRemaining(goal.targetDate);
            const completedMilestones = goal.milestones.filter(m => m.completed).length;
            const categoryColor = getCategoryColor(goal.category);
            
            return (
              <div 
                key={goal.id} 
                className="bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius-lg)] p-4 hover:border-[var(--border-strong)] transition-colors cursor-pointer"
                onClick={() => handleOpenDetail(goal)}
              >
                <div className="flex justify-between items-start mb-2">
                  <span 
                    className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-[var(--radius-sm)]"
                    style={{ backgroundColor: `${categoryColor}20`, color: categoryColor }}
                  >
                    {getCategoryLabel(goal.category)}
                  </span>
                  {daysLeft >= 0 && goal.status === 'active' && (
                    <span className={cn("text-xs", daysLeft < 7 ? "text-[var(--danger)]" : "text-[var(--text-tertiary)]")}>
                      {daysLeft} days left
                    </span>
                  )}
                  {daysLeft < 0 && goal.status === 'active' && (
                    <span className="text-xs text-[var(--danger)]">
                      {Math.abs(daysLeft)} days overdue
                    </span>
                  )}
                </div>
                
                <h3 className="text-sm font-semibold text-[var(--text-primary)] my-2">
                  {goal.title}
                </h3>
                
                <div className="flex items-center gap-3 mt-3">
                  <div className="flex-1 h-1 bg-[var(--border-strong)] rounded-full overflow-hidden">
                    <div 
                      className="h-full rounded-full transition-all duration-500 ease-out" 
                      style={{ width: `${progress}%`, backgroundColor: categoryColor }} 
                    />
                  </div>
                  <span className="text-xs font-medium text-[var(--text-tertiary)] w-8 text-right">
                    {progress}%
                  </span>
                </div>
                
                <div className="mt-2 text-xs text-[var(--text-tertiary)]">
                  {completedMilestones}/{goal.milestones.length} milestones
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Detail Modal */}
      <Modal isOpen={isDetailOpen} onClose={() => setIsDetailOpen(false)} title="Goal Details" size="md">
        {selectedGoal && (
          <div className="flex flex-col space-y-6 pt-2">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span 
                  className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-[var(--radius-sm)]"
                  style={{ 
                    backgroundColor: `${getCategoryColor(selectedGoal.category)}20`, 
                    color: getCategoryColor(selectedGoal.category) 
                  }}
                >
                  {getCategoryLabel(selectedGoal.category)}
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-[var(--radius-sm)] bg-[var(--surface-raised)] text-[var(--text-secondary)]">
                  {GOAL_STATUSES.find(s => s.value === selectedGoal.status)?.label}
                </span>
              </div>
              <h2 className="text-xl font-semibold text-[var(--text-primary)] mb-2">
                {selectedGoal.title}
              </h2>
              {selectedGoal.description && (
                <p className="text-sm text-[var(--text-secondary)] mb-4">
                  {selectedGoal.description}
                </p>
              )}
              <div className="text-xs text-[var(--text-tertiary)] flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                Target: {formatDate(selectedGoal.targetDate)}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3">Milestones</h3>
              <div className="space-y-2">
                {selectedGoal.milestones.length === 0 ? (
                  <p className="text-sm text-[var(--text-tertiary)]">No milestones defined.</p>
                ) : (
                  selectedGoal.milestones.map((milestone) => (
                    <div 
                      key={milestone.id}
                      className="flex items-center gap-3 group cursor-pointer"
                      onClick={() => {
                        toggleMilestone(selectedGoal.id, milestone.id);
                        setSelectedGoal(useGoalStore.getState().goals.find(g => g.id === selectedGoal.id) || selectedGoal);
                      }}
                    >
                      <div className={cn(
                        "h-4 w-4 rounded flex items-center justify-center border transition-colors",
                        milestone.completed 
                          ? "bg-[var(--accent)] border-[var(--accent)] text-white" 
                          : "border-[var(--border-strong)] text-transparent group-hover:border-[var(--text-secondary)]"
                      )}>
                        {milestone.completed && <Check className="w-3 h-3" />}
                      </div>
                      <span className={cn(
                        "text-sm transition-colors",
                        milestone.completed ? "text-[var(--text-tertiary)] line-through" : "text-[var(--text-primary)]"
                      )}>
                        {milestone.title}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-6 border-t border-[var(--border)]">
              <Button 
                variant="secondary" 
                size="sm"
                onClick={() => {
                  setIsDetailOpen(false);
                  setIsModalOpen(true);
                }}
              >
                Edit
              </Button>
              
              {selectedGoal.status !== 'active' && (
                <Button 
                  variant="secondary" 
                  size="sm"
                  onClick={() => {
                    updateGoal(selectedGoal.id, { status: 'active' });
                    setSelectedGoal({ ...selectedGoal, status: 'active' });
                  }}
                >
                  Resume
                </Button>
              )}
              
              {selectedGoal.status === 'active' && (
                <Button 
                  variant="secondary" 
                  size="sm"
                  onClick={() => {
                    updateGoal(selectedGoal.id, { status: 'paused' });
                    setSelectedGoal({ ...selectedGoal, status: 'paused' });
                  }}
                >
                  Pause
                </Button>
              )}

              {selectedGoal.status !== 'completed' && (
                <Button 
                  variant="secondary" 
                  size="sm"
                  className="!text-[var(--success)] !bg-[var(--success)]/10"
                  onClick={() => {
                    updateGoal(selectedGoal.id, { status: 'completed' });
                    setSelectedGoal({ ...selectedGoal, status: 'completed' });
                  }}
                >
                  Mark Complete
                </Button>
              )}

              <div className="flex-1" />
              
              <Button 
                variant="danger" 
                size="sm"
                onClick={() => setIsDeleteDialogOpen(true)}
              >
                Delete
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Goal Form Modal */}
      {isModalOpen && (
        <GoalFormModal 
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            if (!isDetailOpen) setSelectedGoal(null);
          }}
          initialData={selectedGoal}
          onSave={(data: any) => {
            if (selectedGoal) {
              updateGoal(selectedGoal.id, data);
              if (isDetailOpen) {
                setSelectedGoal({ ...selectedGoal, ...data });
              }
            } else {
              addGoal({
                id: nanoid(),
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                ...data
              } as Goal);
            }
            setIsModalOpen(false);
          }}
        />
      )}

      <ConfirmDialog
        isOpen={isDeleteDialogOpen}
        onClose={() => setIsDeleteDialogOpen(false)}
        onConfirm={handleDelete}
        title="Delete Goal"
        message="Are you sure you want to delete this goal? This action cannot be undone."
      />
    </div>
  );
}

function GoalFormModal({ isOpen, onClose, initialData, onSave }: any) {
  const [title, setTitle] = useState(initialData?.title || '');
  const [description, setDescription] = useState(initialData?.description || '');
  const [category, setCategory] = useState<GoalCategory>(initialData?.category || 'personal');
  const [targetDate, setTargetDate] = useState(initialData?.targetDate || new Date().toISOString().split('T')[0]);
  const [status, setStatus] = useState<GoalStatus>(initialData?.status || 'active');
  
  const [milestones, setMilestones] = useState<Milestone[]>(
    initialData?.milestones || [{ id: nanoid(), title: '', completed: false, completedAt: null }]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const validMilestones = milestones.filter(m => m.title.trim() !== '');
    
    onSave({
      title,
      description,
      category,
      targetDate,
      status,
      milestones: validMilestones
    });
  };

  const updateMilestone = (id: string, value: string) => {
    setMilestones(ms => ms.map(m => m.id === id ? { ...m, title: value } : m));
  };

  const removeMilestone = (id: string) => {
    setMilestones(ms => ms.filter(m => m.id !== id));
  };

  const addMilestone = () => {
    setMilestones([...milestones, { id: nanoid(), title: '', completed: false, completedAt: null }]);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={initialData ? "Edit Goal" : "New Goal"} size="md">
      <form onSubmit={handleSubmit} className="flex flex-col gap-5 pt-2">
        <Input 
          label="Goal Title" 
          value={title} 
          onChange={e => setTitle(e.target.value)} 
          placeholder="e.g. Run a Marathon"
          required
        />
        
        <Textarea 
          label="Description" 
          value={description} 
          onChange={e => setDescription(e.target.value)} 
          placeholder="Why is this goal important?"
          rows={3}
        />
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Select 
            label="Category" 
            value={category} 
            onChange={e => setCategory(e.target.value as GoalCategory)}
            options={GOAL_CATEGORIES}
          />
          <Input 
            label="Target Date" 
            type="date"
            value={targetDate} 
            onChange={e => setTargetDate(e.target.value)} 
            required
          />
        </div>

        {initialData && (
          <Select 
            label="Status" 
            value={status} 
            onChange={e => setStatus(e.target.value as GoalStatus)}
            options={GOAL_STATUSES}
          />
        )}

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-semibold text-[var(--text-secondary)] uppercase">Milestones</label>
            <Button type="button" variant="ghost" size="sm" onClick={addMilestone}>
              <Plus className="h-3 w-3 mr-1" /> Add Step
            </Button>
          </div>
          <div className="flex flex-col gap-2">
            {milestones.map((m, i) => (
              <div key={m.id} className="flex items-center gap-2">
                <div className="w-5 text-center text-xs text-[var(--text-tertiary)]">{i + 1}.</div>
                <Input 
                  value={m.title} 
                  onChange={e => updateMilestone(m.id, e.target.value)} 
                  placeholder="e.g. Buy running shoes"
                  className="flex-1"
                />
                <Button 
                  type="button" 
                  variant="ghost" 
                  className="text-[var(--text-tertiary)] hover:text-[var(--danger)] px-2"
                  onClick={() => removeMilestone(m.id)}
                  disabled={milestones.length === 1 && !m.title}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-6 mt-2 border-t border-[var(--border)]">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit">Save Goal</Button>
        </div>
      </form>
    </Modal>
  );
}
