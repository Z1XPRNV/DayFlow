import { useState, useMemo } from 'react';
import { 
  DndContext, 
  DragOverlay, 
  closestCorners,
  KeyboardSensor, 
  PointerSensor, 
  useSensor, 
  useSensors,
  useDroppable,
  type DragStartEvent,
  type DragEndEvent
} from '@dnd-kit/core';
import { 
  SortableContext, 
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { 
  Plus, 
  LayoutList, 
  KanbanSquare, 
  Check, 
  Circle, 
  Trash2,
  Search,
  Calendar
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { generateUUID } from '../lib/utils';

import { PageShell } from '../components/layout/PageShell';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Modal } from '../components/ui/Modal';
import { Textarea } from '../components/ui/Textarea';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';

import { useTaskStore } from '../stores/useTaskStore';
import { TASK_PRIORITIES, TASK_CATEGORIES, TASK_STATUSES } from '../lib/constants';
import type { Task, TaskStatus, TaskPriority, TaskCategory } from '../types';
import { cn } from '../lib/utils';

// --- Subcomponents for Board View ---

function SortableTaskCard({ task, onClick }: { task: Task; onClick: (task: Task) => void }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id, data: { type: 'Task', task } });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const priorityDef = TASK_PRIORITIES.find(p => p.value === task.priority);
  const categoryDef = TASK_CATEGORIES.find(c => c.value === task.category);
  const isDone = task.status === 'done';

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={cn(
        'group relative cursor-grab active:cursor-grabbing mb-2 outline-none select-none touch-none',
        isDragging && 'opacity-30'
      )}
      onClick={() => onClick(task)}
    >
      <div className={cn(
        "p-3.5 bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius-md)] hover:border-[var(--border-strong)] transition-all duration-150 shadow-[var(--shadow-sm)]",
        isDone && "opacity-60 bg-[var(--bg-subtle)]"
      )}>
        <h4 className={cn("text-[13px] font-medium leading-snug mb-2.5", isDone ? "text-[var(--text-tertiary)] line-through" : "text-[var(--text-primary)]")}>
          {task.title}
        </h4>
        
        <div className="flex items-center gap-2 text-[11px] flex-wrap">
          {categoryDef && (
            <div className="flex items-center gap-1.5 text-[var(--text-secondary)] font-medium">
              <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: categoryDef.color }} />
              <span className="capitalize">{categoryDef.label}</span>
            </div>
          )}
          
          {priorityDef && task.priority !== 'low' && (
            <span 
              className={cn(
                "px-1.5 py-0.5 rounded-[var(--radius-sm)] font-medium text-[10px] capitalize",
                task.priority === 'urgent' && "bg-[var(--danger-dim)] text-[var(--danger)]",
                task.priority === 'high' && "bg-[var(--warning-dim)] text-[var(--warning)]",
                task.priority === 'medium' && "bg-[var(--accent-dim)] text-[var(--accent)]"
              )}
            >
              {task.priority}
            </span>
          )}

          {task.dueDate && (
            <span className="text-[var(--text-tertiary)] ml-auto flex items-center gap-1 text-[10px]">
              <Calendar size={11} />
              {format(parseISO(task.dueDate), 'MMM d')}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function BoardColumn({
  status,
  title,
  tasks,
  onTaskClick,
}: {
  status: TaskStatus;
  title: string;
  tasks: Task[];
  onTaskClick: (task: Task) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: status,
    data: { type: 'Column', status },
  });

  return (
    <div className="flex flex-col h-full min-w-[260px] flex-1 max-w-xs">
      <div className="flex items-center justify-between mb-3 px-1">
        <div className="flex items-center gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">{title}</h3>
          <span className="text-[10px] font-semibold text-[var(--text-tertiary)] bg-[var(--surface)] px-1.5 py-0.5 rounded-[var(--radius)]">
            {tasks.length}
          </span>
        </div>
      </div>
      
      <div 
        ref={setNodeRef}
        className={cn(
          "flex-1 overflow-y-auto bg-[var(--bg-subtle)] border rounded-[var(--radius-lg)] p-2.5 min-h-[320px] transition-all duration-150",
          isOver ? "border-[var(--accent)] bg-[var(--surface)]/80 ring-1 ring-[var(--accent-dim)]" : "border-[var(--border)]"
        )}
      >
        <SortableContext items={tasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
          <div className="flex flex-col min-h-full">
            {tasks.map(task => (
              <SortableTaskCard key={task.id} task={task} onClick={onTaskClick} />
            ))}
            
            {tasks.length === 0 && (
              <div className="flex-1 flex flex-col items-center justify-center rounded-[var(--radius)] border border-dashed border-[var(--border)] p-6 min-h-[140px]">
                <span className="text-xs text-[var(--text-tertiary)]">No tasks in {title}</span>
                <span className="text-[11px] text-[var(--text-tertiary)] opacity-70 mt-0.5">Drag tasks here</span>
              </div>
            )}
          </div>
        </SortableContext>
      </div>
    </div>
  );
}

// --- Main Page Component ---

export default function Tasks() {
  const { tasks, addTask, updateTask, deleteTask, toggleComplete, moveTask, reorderTasks } = useTaskStore();
  
  const [view, setView] = useState<'board' | 'list'>('board');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPriority, setFilterPriority] = useState<string>('all');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  
  const [activeDragTask, setActiveDragTask] = useState<Task | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    status: 'today' as TaskStatus,
    priority: 'medium' as TaskPriority,
    category: 'work' as TaskCategory,
    dueDate: '',
    dueTime: '',
  });

  const filteredTasks = useMemo(() => {
    return tasks.filter(task => {
      const matchSearch = !searchQuery || 
                          task.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          task.description.toLowerCase().includes(searchQuery.toLowerCase());
      const matchPriority = filterPriority === 'all' || task.priority === filterPriority;
      const matchCategory = filterCategory === 'all' || task.category === filterCategory;
      const matchStatus = filterStatus === 'all' || task.status === filterStatus;
      
      return matchSearch && matchPriority && matchCategory && matchStatus;
    });
  }, [tasks, searchQuery, filterPriority, filterCategory, filterStatus]);

  const tasksByStatus = useMemo(() => {
    return {
      backlog: filteredTasks.filter(t => t.status === 'backlog'),
      today: filteredTasks.filter(t => t.status === 'today'),
      'in-progress': filteredTasks.filter(t => t.status === 'in-progress'),
      done: filteredTasks.filter(t => t.status === 'done'),
    };
  }, [filteredTasks]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;
    const task = tasks.find(t => t.id === active.id);
    if (task) setActiveDragTask(task);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveDragTask(null);
    const { active, over } = event;
    
    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    const activeTask = tasks.find(t => t.id === activeId);
    if (!activeTask) return;

    // Dropped on a Column directly
    const isOverColumn = TASK_STATUSES.some(s => s.value === overId);
    if (isOverColumn) {
      const newStatus = overId as TaskStatus;
      moveTask(activeId, newStatus);
      return;
    }

    // Dropped on another task
    const overTask = tasks.find(t => t.id === overId);
    if (overTask) {
      if (activeTask.status === overTask.status) {
        // Same column reordering
        reorderTasks(activeId, overId);
      } else {
        // Cross column move to specific task position
        const targetStatusTasks = tasks.filter(t => t.status === overTask.status);
        const targetIndex = targetStatusTasks.findIndex(t => t.id === overId);
        moveTask(activeId, overTask.status, targetIndex >= 0 ? targetIndex : undefined);
      }
    }
  };

  const openAddModal = (initialStatus: TaskStatus = 'today') => {
    setEditingTask(null);
    setFormData({
      title: '',
      description: '',
      status: initialStatus,
      priority: 'medium',
      category: 'work',
      dueDate: '',
      dueTime: '',
    });
    setIsModalOpen(true);
  };

  const openEditModal = (task: Task) => {
    setEditingTask(task);
    setFormData({
      title: task.title,
      description: task.description,
      status: task.status,
      priority: task.priority,
      category: task.category,
      dueDate: task.dueDate || '',
      dueTime: task.dueTime || '',
    });
    setIsModalOpen(true);
  };

  const handleSaveTask = () => {
    if (!formData.title.trim()) return;

    if (editingTask) {
      updateTask(editingTask.id, {
        ...formData,
        dueDate: formData.dueDate || null,
        dueTime: formData.dueTime || null,
      });
    } else {
      addTask({
        id: generateUUID(),
        ...formData,
        dueDate: formData.dueDate || null,
        dueTime: formData.dueTime || null,
        completedAt: formData.status === 'done' ? new Date().toISOString() : null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }
    setIsModalOpen(false);
  };

  const handleDelete = () => {
    if (editingTask) {
      deleteTask(editingTask.id);
      setIsDeleteDialogOpen(false);
      setIsModalOpen(false);
    }
  };

  const cycleStatus = (task: Task) => {
    const currentIndex = TASK_STATUSES.findIndex(s => s.value === task.status);
    const nextIndex = (currentIndex + 1) % TASK_STATUSES.length;
    const newStatus = TASK_STATUSES[nextIndex].value;
    moveTask(task.id, newStatus);
  };

  return (
    <PageShell
      title="Tasks"
      subtitle="Manage, prioritize, and track your work"
      actions={
        <Button onClick={() => openAddModal('today')} size="sm" icon={<Plus size={16} />}>
          New Task
        </Button>
      }
    >
      {/* Filter/toolbar row */}
      <div className="flex flex-wrap items-center gap-2.5 mb-6">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]" />
          <input
            type="text"
            placeholder="Search tasks..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-8 pl-8 pr-3 text-xs bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius)] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] outline-none focus:border-[var(--border-focus)] transition-colors"
          />
        </div>
        
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="h-8 px-2.5 text-xs bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius)] text-[var(--text-primary)] outline-none focus:border-[var(--border-focus)] transition-colors cursor-pointer"
        >
          <option value="all">All Statuses</option>
          {TASK_STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        
        <select
          value={filterPriority}
          onChange={(e) => setFilterPriority(e.target.value)}
          className="h-8 px-2.5 text-xs bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius)] text-[var(--text-primary)] outline-none focus:border-[var(--border-focus)] transition-colors cursor-pointer"
        >
          <option value="all">All Priorities</option>
          {TASK_PRIORITIES.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
        </select>

        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="h-8 px-2.5 text-xs bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius)] text-[var(--text-primary)] outline-none focus:border-[var(--border-focus)] transition-colors cursor-pointer hidden sm:block"
        >
          <option value="all">All Categories</option>
          {TASK_CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
        </select>

        <div className="ml-auto bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius)] p-0.5 flex">
          <button
            onClick={() => setView('board')}
            title="Board view"
            className={cn(
              "p-1.5 rounded-[var(--radius-sm)] transition-colors",
              view === 'board' ? "bg-[var(--surface-raised)] text-[var(--text-primary)] shadow-xs" : "text-[var(--text-tertiary)] hover:text-[var(--text-secondary)]"
            )}
          >
            <KanbanSquare size={14} />
          </button>
          <button
            onClick={() => setView('list')}
            title="List view"
            className={cn(
              "p-1.5 rounded-[var(--radius-sm)] transition-colors",
              view === 'list' ? "bg-[var(--surface-raised)] text-[var(--text-primary)] shadow-xs" : "text-[var(--text-tertiary)] hover:text-[var(--text-secondary)]"
            )}
          >
            <LayoutList size={14} />
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      {view === 'board' ? (
        <div className="flex gap-4 overflow-x-auto pb-4 min-h-[500px]">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
          >
            {TASK_STATUSES.map(status => (
              <BoardColumn 
                key={status.value} 
                status={status.value}
                title={status.label}
                tasks={tasksByStatus[status.value]}
                onTaskClick={openEditModal}
              />
            ))}
            
            <DragOverlay>
              {activeDragTask ? (
                <div className="bg-[var(--surface-raised)] border border-[var(--border-strong)] rounded-[var(--radius-md)] p-3.5 shadow-2xl opacity-95 rotate-1 w-[260px]">
                  <h4 className="text-[13px] font-medium text-[var(--text-primary)] leading-tight mb-2">
                    {activeDragTask.title}
                  </h4>
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="capitalize text-[var(--text-secondary)]">{activeDragTask.category}</span>
                    <span className="capitalize text-[var(--text-tertiary)] font-medium">· {activeDragTask.priority}</span>
                  </div>
                </div>
              ) : null}
            </DragOverlay>
          </DndContext>
        </div>
      ) : (
        <div className="flex flex-col bg-[var(--surface)] border border-[var(--border)] rounded-[var(--radius-lg)] overflow-hidden">
          {filteredTasks.length === 0 ? (
            <div className="py-16 text-center text-[var(--text-secondary)] text-sm flex flex-col items-center justify-center">
              <p className="text-xs text-[var(--text-tertiary)] mb-3">
                {tasks.length === 0 ? "No tasks yet. Create your first task to start organizing." : "No tasks match your current filters."}
              </p>
              {tasks.length === 0 && (
                <Button size="sm" onClick={() => openAddModal()} icon={<Plus size={13} />}>
                  Create your first task
                </Button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-[var(--border)]">
              {filteredTasks.map(task => {
                const priorityDef = TASK_PRIORITIES.find(p => p.value === task.priority);
                const categoryDef = TASK_CATEGORIES.find(c => c.value === task.category);
                const statusDef = TASK_STATUSES.find(s => s.value === task.status);
                const isDone = task.status === 'done';

                return (
                  <div 
                    key={task.id} 
                    className="group flex items-center px-4 py-3 hover:bg-[var(--surface-raised)] cursor-pointer transition-colors"
                    onClick={() => openEditModal(task)}
                  >
                    <div className="w-8 shrink-0 flex items-center" onClick={(e) => e.stopPropagation()}>
                      <button 
                        onClick={() => toggleComplete(task.id)}
                        className="text-[var(--text-tertiary)] hover:text-[var(--text-secondary)] transition-colors p-1"
                      >
                        {isDone ? (
                          <Check size={16} className="text-[var(--accent)]" />
                        ) : (
                          <Circle size={16} />
                        )}
                      </button>
                    </div>
                    
                    <div className="flex-1 min-w-0 pr-4">
                      <h4 className={cn("text-sm font-medium truncate transition-colors", isDone ? 'text-[var(--text-tertiary)] line-through opacity-60' : 'text-[var(--text-primary)]')}>
                        {task.title}
                      </h4>
                      {task.description && (
                        <p className="text-xs text-[var(--text-tertiary)] truncate mt-0.5">
                          {task.description}
                        </p>
                      )}
                    </div>
                    
                    <div className="w-28 shrink-0 hidden sm:flex items-center text-xs text-[var(--text-secondary)] font-medium">
                      {categoryDef && (
                        <div className="flex items-center gap-1.5">
                          <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: categoryDef.color }} />
                          <span className="capitalize">{categoryDef.label}</span>
                        </div>
                      )}
                    </div>
                    
                    <div className="w-24 shrink-0 hidden md:flex items-center text-xs">
                      {priorityDef && task.priority !== 'low' && (
                        <span 
                          className={cn(
                            "px-1.5 py-0.5 rounded-[var(--radius-sm)] font-medium text-[10px] capitalize",
                            task.priority === 'urgent' && "bg-[var(--danger-dim)] text-[var(--danger)]",
                            task.priority === 'high' && "bg-[var(--warning-dim)] text-[var(--warning)]",
                            task.priority === 'medium' && "bg-[var(--accent-dim)] text-[var(--accent)]"
                          )}
                        >
                          {task.priority}
                        </span>
                      )}
                    </div>
                    
                    <div className="w-24 shrink-0 hidden lg:flex items-center text-xs text-[var(--text-tertiary)]">
                      {task.dueDate ? format(parseISO(task.dueDate), 'MMM d') : '-'}
                    </div>

                    <div className="w-24 shrink-0 hidden md:flex items-center justify-end" onClick={(e) => { e.stopPropagation(); cycleStatus(task); }}>
                      <span className="text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors capitalize cursor-pointer px-2 py-1 rounded bg-[var(--bg-subtle)] border border-[var(--border)] font-medium">
                        {statusDef?.label}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingTask ? "Edit Task" : "New Task"}
      >
        <div className="space-y-4">
          <Input
            label="Title"
            placeholder="What needs to be done?"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            autoFocus
          />
          
          <Textarea
            label="Description (optional)"
            placeholder="Add some details..."
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          />

          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Status"
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value as TaskStatus })}
              options={TASK_STATUSES}
            />
            <Select
              label="Priority"
              value={formData.priority}
              onChange={(e) => setFormData({ ...formData, priority: e.target.value as TaskPriority })}
              options={TASK_PRIORITIES}
            />
          </div>

          <Select
            label="Category"
            value={formData.category}
            onChange={(e) => setFormData({ ...formData, category: e.target.value as TaskCategory })}
            options={TASK_CATEGORIES}
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              type="date"
              label="Due Date (optional)"
              value={formData.dueDate}
              onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
            />
            <Input
              type="time"
              label="Due Time (optional)"
              value={formData.dueTime}
              onChange={(e) => setFormData({ ...formData, dueTime: e.target.value })}
            />
          </div>

          <div className="flex items-center justify-between pt-4 mt-2 border-t border-[var(--border)]">
            {editingTask ? (
              <Button variant="danger" size="sm" onClick={() => setIsDeleteDialogOpen(true)} icon={<Trash2 size={14} />}>
                Delete
              </Button>
            ) : (
              <div />
            )}
            
            <div className="flex gap-3">
              <Button variant="secondary" size="sm" onClick={() => setIsModalOpen(false)}>Cancel</Button>
              <Button onClick={handleSaveTask} size="sm" disabled={!formData.title.trim()}>
                {editingTask ? 'Save Changes' : 'Create Task'}
              </Button>
            </div>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={isDeleteDialogOpen}
        onClose={() => setIsDeleteDialogOpen(false)}
        onConfirm={handleDelete}
        title="Delete Task"
        message="Are you sure you want to delete this task? This action cannot be undone."
      />
    </PageShell>
  );
}
