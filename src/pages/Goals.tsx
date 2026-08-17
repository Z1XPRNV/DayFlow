import React, { useState } from 'react';
import { generateUUID } from '../lib/utils';
import { Plus, Target, Trash2, Calendar, Check, ChevronDown, ChevronUp } from 'lucide-react';
import { PageShell } from '../components/layout/PageShell';
import { Card } from '../components/ui/Card';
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
  const [expandedGoalId, setExpandedGoalId] = useState<string | null>(null);
  
  const [selectedGoal, setSelectedGoal] = useState<Goal | null>(null);
  
  const filteredGoals = goals.filter(g => g.status === activeTab);

  const activeCount = goals.filter(g => g.status === 'active').length;
  const completedCount = goals.filter(g => g.status === 'completed').length;
  const pausedCount = goals.filter(g => g.status === 'paused').length;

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
    return GOAL_CATEGORIES.find(c => c.value === value)?.color || 'var(--accent)';
  };
  
  const getCategoryLabel = (value: string) => {
    return GOAL_CATEGORIES.find(c => c.value === value)?.label || value;
  };

  const toggleExpand = (goalId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedGoalId(prev => prev === goalId ? null : goalId);
  };

  return (
    <PageShell
      title="Goals"
      subtitle="Define high-level objectives and track milestone progress"
      actions={
        <Button 
          onClick={() => { setSelectedGoal(null); setIsModalOpen(true); }} 
          size="sm"
          icon={<Plus className="w-4 h-4" />}
        >
          New Goal
        </Button>
      }
    >
      {/* Tabs */}
      <div className="flex gap-1.5 mb-6">
        <button
          onClick={() => setActiveTab('active')}
          className={cn(
            "px-3.5 py-1.5 text-xs rounded-[var(--radius)] transition-all font-medium flex items-center gap-1.5",
            activeTab === 'active'
              ? "bg-[var(--surface-raised)] text-[var(--text-primary)] shadow-xs"
              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface)]"
          )}
        >
          Active
          <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-[var(--surface-overlay)] text-[var(--text-tertiary)]">
            {activeCount}
          </span>
        </button>
        <button
          onClick={() => setActiveTab('completed')}
          className={cn(
            "px-3.5 py-1.5 text-xs rounded-[var(--radius)] transition-all font-medium flex items-center gap-1.5",
            activeTab === 'completed'
              ? "bg-[var(--surface-raised)] text-[var(--text-primary)] shadow-xs"
              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface)]"
          )}
        >
          Completed
          <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-[var(--surface-overlay)] text-[var(--text-tertiary)]">
            {completedCount}
          </span>
        </button>
        <button
          onClick={() => setActiveTab('paused')}
          className={cn(
            "px-3.5 py-1.5 text-xs rounded-[var(--radius)] transition-all font-medium flex items-center gap-1.5",
            activeTab === 'paused'
              ? "bg-[var(--surface-raised)] text-[var(--text-primary)] shadow-xs"
              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface)]"
          )}
        >
          Paused
          <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-[var(--surface-overlay)] text-[var(--text-tertiary)]">
            {pausedCount}
          </span>
        </button>
      </div>

      {/* Goals List */}
      {filteredGoals.length === 0 ? (
        <Card className="py-20 text-center">
          <div className="flex flex-col items-center justify-center">
            <Target className="w-12 h-12 text-[var(--text-tertiary)] mb-4" />
            <p className="text-[var(--text-primary)] font-medium mb-1">No {activeTab} goals</p>
            <p className="text-sm text-[var(--text-secondary)] mb-6">
              {activeTab === 'active' ? "Break down your big dreams into actionable milestones." : `You have no ${activeTab} goals right now.`}
            </p>
            {activeTab === 'active' && (
              <Button onClick={() => { setSelectedGoal(null); setIsModalOpen(true); }}>
                Create First Goal
              </Button>
            )}
          </div>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredGoals.map(goal => {
            const progress = getGoalProgress(goal.milestones);
            const daysLeft = getDaysRemaining(goal.targetDate);
            const completedMilestones = goal.milestones.filter(m => m.completed).length;
            const categoryColor = getCategoryColor(goal.category);
            const isExpanded = expandedGoalId === goal.id;
            
            return (
              <Card 
                key={goal.id} 
                className="hover:border-[var(--border-strong)] transition-all cursor-pointer overflow-hidden"
                onClick={() => handleOpenDetail(goal)}
                padding="sm"
              >
                <div className="flex justify-between items-start mb-2">
                  <span 
                    className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-[var(--radius-sm)]"
                    style={{ backgroundColor: `${categoryColor}20`, color: categoryColor }}
                  >
                    {getCategoryLabel(goal.category)}
                  </span>
                  
                  <div className="flex items-center gap-2">
                    {daysLeft >= 0 && goal.status === 'active' && (
                      <span className={cn("text-xs font-medium", daysLeft <= 7 ? "text-[var(--danger)]" : "text-[var(--text-tertiary)]")}>
                        {daysLeft === 0 ? 'Due today' : `${daysLeft}d left`}
                      </span>
                    )}
                    {daysLeft < 0 && goal.status === 'active' && (
                      <span className="text-xs font-medium text-[var(--danger)]">
                        {Math.abs(daysLeft)}d overdue
                      </span>
                    )}
                    {goal.status === 'completed' && (
                      <span className="text-xs font-medium text-[var(--success)] flex items-center gap-1">
                        <Check size={12} /> Complete
                      </span>
                    )}
                  </div>
                </div>
                
                <h3 className="text-sm font-semibold text-[var(--text-primary)] my-1.5">
                  {goal.title}
                </h3>
                
                {goal.description && (
                  <p className="text-xs text-[var(--text-secondary)] line-clamp-2 mb-2">
                    {goal.description}
                  </p>
                )}

                {/* Progress Bar */}
                <div className="flex items-center gap-3 my-2.5">
                  <div className="flex-1 h-1.5 bg-[var(--border-strong)] rounded-full overflow-hidden">
                    <div 
                      className="h-full rounded-full transition-all duration-500 ease-out" 
                      style={{ 
                        width: `${progress}%`, 
                        backgroundColor: goal.status === 'completed' ? 'var(--success)' : categoryColor 
                      }} 
                    />
                  </div>
                  <span className="text-xs font-medium text-[var(--text-tertiary)] w-8 text-right font-mono">
                    {progress}%
                  </span>
                </div>
                
                {/* Milestone Summary & Quick Toggle */}
                <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-[var(--border)] text-xs text-[var(--text-tertiary)]">
                  <span>
                    {completedMilestones}/{goal.milestones.length} milestones complete
                  </span>

                  {goal.milestones.length > 0 && (
                    <button
                      type="button"
                      onClick={(e) => toggleExpand(goal.id, e)}
                      className="flex items-center gap-1 hover:text-[var(--text-primary)] transition-colors p-1"
                    >
                      <span>{isExpanded ? 'Hide Steps' : 'Quick View'}</span>
                      {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                    </button>
                  )}
                </div>

                {/* Expanded Inline Milestones */}
                {isExpanded && goal.milestones.length > 0 && (
                  <div 
                    className="mt-3 pt-3 border-t border-[var(--border)] space-y-2 bg-[var(--bg-subtle)]/60 -mx-4 -mb-4 p-4 rounded-b-[var(--radius-lg)]"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {goal.milestones.map(m => (
                      <div
                        key={m.id}
                        onClick={() => toggleMilestone(goal.id, m.id)}
                        className="flex items-center gap-2.5 group cursor-pointer"
                      >
                        <div className={cn(
                          "h-4 w-4 rounded flex items-center justify-center border transition-all duration-150 shrink-0",
                          m.completed 
                            ? "bg-[var(--accent)] border-[var(--accent)] text-white check-pop" 
                            : "border-[var(--border-strong)] hover:border-[var(--text-secondary)] bg-[var(--surface)]"
                        )}>
                          {m.completed && <Check className="w-3 h-3 stroke-[3]" />}
                        </div>
                        <span className={cn(
                          "text-xs transition-colors truncate",
                          m.completed ? "text-[var(--text-tertiary)] line-through opacity-70" : "text-[var(--text-primary)]"
                        )}>
                          {m.title}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Detail Modal */}
      <Modal isOpen={isDetailOpen} onClose={() => setIsDetailOpen(false)} title="Goal Details" size="md">
        {selectedGoal && (() => {
          const currentGoal = goals.find(g => g.id === selectedGoal.id) || selectedGoal;
          return (
            <div className="flex flex-col space-y-5 pt-1">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span 
                    className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-[var(--radius-sm)]"
                    style={{ 
                      backgroundColor: `${getCategoryColor(currentGoal.category)}20`, 
                      color: getCategoryColor(currentGoal.category) 
                    }}
                  >
                    {getCategoryLabel(currentGoal.category)}
                  </span>
                  <span className={cn(
                    "text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-[var(--radius-sm)]",
                    currentGoal.status === 'completed' ? "bg-[var(--success-dim)] text-[var(--success)]" : "bg-[var(--surface-raised)] text-[var(--text-secondary)]"
                  )}>
                    {GOAL_STATUSES.find(s => s.value === currentGoal.status)?.label}
                  </span>
                </div>
                <h2 className="text-lg font-semibold text-[var(--text-primary)] mb-1.5">
                  {currentGoal.title}
                </h2>
                {currentGoal.description && (
                  <p className="text-sm text-[var(--text-secondary)] mb-3 leading-relaxed">
                    {currentGoal.description}
                  </p>
                )}
                <div className="text-xs text-[var(--text-tertiary)] flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  Target Date: {formatDate(currentGoal.targetDate)}
                </div>
              </div>

              {/* Milestone Checklist */}
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">Milestones</h3>
                  <span className="text-xs font-medium text-[var(--text-tertiary)]">
                    {getGoalProgress(currentGoal.milestones)}% complete
                  </span>
                </div>
                
                <div className="space-y-2 max-h-56 overflow-y-auto custom-scrollbar p-1">
                  {currentGoal.milestones.length === 0 ? (
                    <p className="text-xs text-[var(--text-tertiary)]">No milestones defined.</p>
                  ) : (
                    currentGoal.milestones.map((milestone) => (
                      <div 
                        key={milestone.id}
                        className="flex items-center gap-3 p-2 rounded-[var(--radius-sm)] hover:bg-[var(--surface)] transition-colors cursor-pointer group"
                        onClick={() => toggleMilestone(currentGoal.id, milestone.id)}
                      >
                        <div className={cn(
                          "h-4 w-4 rounded flex items-center justify-center border transition-all duration-150 shrink-0",
                          milestone.completed 
                            ? "bg-[var(--accent)] border-[var(--accent)] text-white check-pop" 
                            : "border-[var(--border-strong)] text-transparent group-hover:border-[var(--text-secondary)] bg-[var(--surface)]"
                        )}>
                          {milestone.completed && <Check className="w-3 h-3 stroke-[3]" />}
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

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2 pt-4 border-t border-[var(--border)]">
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
                
                {currentGoal.status !== 'active' && (
                  <Button 
                    variant="secondary" 
                    size="sm"
                    onClick={() => {
                      updateGoal(currentGoal.id, { status: 'active' });
                    }}
                  >
                    Resume
                  </Button>
                )}
                
                {currentGoal.status === 'active' && (
                  <Button 
                    variant="secondary" 
                    size="sm"
                    onClick={() => {
                      updateGoal(currentGoal.id, { status: 'paused' });
                    }}
                  >
                    Pause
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
          );
        })()}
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
            } else {
              addGoal({
                id: generateUUID(),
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
        message="Are you sure you want to delete this goal? All milestones will be removed."
      />
    </PageShell>
  );
}

function GoalFormModal({ isOpen, onClose, initialData, onSave }: any) {
  const [title, setTitle] = useState(initialData?.title || '');
  const [description, setDescription] = useState(initialData?.description || '');
  const [category, setCategory] = useState<GoalCategory>(initialData?.category || 'personal');
  const [targetDate, setTargetDate] = useState(initialData?.targetDate || new Date().toISOString().split('T')[0]);
  const [status, setStatus] = useState<GoalStatus>(initialData?.status || 'active');
  
  const [milestones, setMilestones] = useState<Milestone[]>(
    initialData?.milestones || [{ id: generateUUID(), title: '', completed: false, completedAt: null }]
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
    setMilestones([...milestones, { id: generateUUID(), title: '', completed: false, completedAt: null }]);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={initialData ? "Edit Goal" : "New Goal"} size="md">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4 pt-1">
        <Input 
          label="Goal Title" 
          value={title} 
          onChange={e => setTitle(e.target.value)} 
          placeholder="e.g. Launch Personal Portfolio"
          required
          autoFocus
        />
        
        <Textarea 
          label="Description (optional)" 
          value={description} 
          onChange={e => setDescription(e.target.value)} 
          placeholder="Why does this goal matter?"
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
            <label className="text-xs font-medium text-[var(--text-secondary)]">Milestones</label>
            <Button type="button" variant="ghost" size="sm" onClick={addMilestone} className="h-7 text-xs">
              <Plus className="h-3 w-3 mr-1" /> Add Step
            </Button>
          </div>
          <div className="flex flex-col gap-2 max-h-48 overflow-y-auto custom-scrollbar p-1">
            {milestones.map((m, i) => (
              <div key={m.id} className="flex items-center gap-2">
                <div className="w-5 text-center text-xs text-[var(--text-tertiary)]">{i + 1}.</div>
                <Input 
                  value={m.title} 
                  onChange={e => updateMilestone(m.id, e.target.value)} 
                  placeholder="e.g. Design wireframes in Figma"
                  className="flex-1"
                />
                <Button 
                  type="button" 
                  variant="ghost" 
                  className="text-[var(--text-tertiary)] hover:text-[var(--danger)] px-2 h-8"
                  onClick={() => removeMilestone(m.id)}
                  disabled={milestones.length === 1 && !m.title}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-2.5 pt-4 mt-2 border-t border-[var(--border)]">
          <Button type="button" variant="secondary" onClick={onClose} size="sm">Cancel</Button>
          <Button type="submit" size="sm">Save Goal</Button>
        </div>
      </form>
    </Modal>
  );
}
