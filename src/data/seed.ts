import { generateUUID } from '../lib/utils';
import { format, subDays, addDays, startOfWeek, subHours } from 'date-fns';
import type {
  Task,
  Habit,
  HabitCompletion,
  Goal,
  TimeBlock,
  FocusSession,
  UserProfile,
} from '../types';

const now = new Date();

export function seedUserProfile(): UserProfile {
  return {
    name: 'Alex',
    primaryGoal: 'Build better habits and stay productive',
    workingHoursStart: '09:00',
    workingHoursEnd: '17:00',
    energyPattern: 'morning',
    habitsToBuild: ['Exercise daily', 'Read 30 minutes', 'Drink 8 glasses of water'],
  };
}

export function seedTasks(): Task[] {
  const tasks: Task[] = [
    // Backlog
    {
      id: generateUUID(),
      title: 'Research competitor analysis tools',
      description: 'Find top 3 tools for market research.',
      status: 'backlog',
      priority: 'medium',
      category: 'work',
      dueDate: format(addDays(now, 7), 'yyyy-MM-dd'),
      dueTime: null,
      completedAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: generateUUID(),
      title: 'Plan Q4 marketing strategy',
      description: 'Draft the main points for the Q4 strategy.',
      status: 'backlog',
      priority: 'high',
      category: 'work',
      dueDate: format(addDays(now, 14), 'yyyy-MM-dd'),
      dueTime: null,
      completedAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: generateUUID(),
      title: 'Buy new running shoes',
      description: 'Check out local stores for discounts.',
      status: 'backlog',
      priority: 'low',
      category: 'health',
      dueDate: null,
      dueTime: null,
      completedAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: generateUUID(),
      title: 'Read chapter 4 of TypeScript handbook',
      description: 'Focus on advanced types and generics.',
      status: 'backlog',
      priority: 'medium',
      category: 'learning',
      dueDate: format(addDays(now, 3), 'yyyy-MM-dd'),
      dueTime: null,
      completedAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: generateUUID(),
      title: 'Review investment portfolio',
      description: 'Rebalance if necessary.',
      status: 'backlog',
      priority: 'medium',
      category: 'finance',
      dueDate: format(addDays(now, 10), 'yyyy-MM-dd'),
      dueTime: null,
      completedAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },

    // Today
    {
      id: generateUUID(),
      title: 'Review pull request #142',
      description: 'Check for performance regressions.',
      status: 'today',
      priority: 'high',
      category: 'work',
      dueDate: format(now, 'yyyy-MM-dd'),
      dueTime: '11:00',
      completedAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: generateUUID(),
      title: 'Update project documentation',
      description: 'Add setup instructions for the new module.',
      status: 'today',
      priority: 'medium',
      category: 'work',
      dueDate: format(now, 'yyyy-MM-dd'),
      dueTime: '15:00',
      completedAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: generateUUID(),
      title: 'Send weekly report',
      description: 'Compile metrics for the week.',
      status: 'today',
      priority: 'urgent',
      category: 'work',
      dueDate: format(now, 'yyyy-MM-dd'),
      dueTime: '16:30',
      completedAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: generateUUID(),
      title: 'Call mom',
      description: 'Catch up.',
      status: 'today',
      priority: 'high',
      category: 'personal',
      dueDate: format(now, 'yyyy-MM-dd'),
      dueTime: '19:00',
      completedAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },

    // In Progress
    {
      id: generateUUID(),
      title: 'Design new landing page',
      description: 'Create wireframes and mockups in Figma.',
      status: 'in-progress',
      priority: 'high',
      category: 'creative',
      dueDate: format(addDays(now, 2), 'yyyy-MM-dd'),
      dueTime: null,
      completedAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: generateUUID(),
      title: 'Refactor authentication module',
      description: 'Use the new JWT library.',
      status: 'in-progress',
      priority: 'urgent',
      category: 'work',
      dueDate: format(addDays(now, 1), 'yyyy-MM-dd'),
      dueTime: null,
      completedAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: generateUUID(),
      title: 'Organize workspace',
      description: 'Clean desk and sort cables.',
      status: 'in-progress',
      priority: 'low',
      category: 'personal',
      dueDate: format(now, 'yyyy-MM-dd'),
      dueTime: null,
      completedAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },

    // Done
    {
      id: generateUUID(),
      title: 'Fix navbar responsive bug',
      description: 'Menu wasn\'t collapsing on mobile.',
      status: 'done',
      priority: 'high',
      category: 'work',
      dueDate: format(subDays(now, 1), 'yyyy-MM-dd'),
      dueTime: null,
      completedAt: subDays(now, 1).toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: generateUUID(),
      title: 'Write unit tests for payment service',
      description: 'Coverage should be above 90%.',
      status: 'done',
      priority: 'medium',
      category: 'work',
      dueDate: format(subDays(now, 2), 'yyyy-MM-dd'),
      dueTime: null,
      completedAt: subDays(now, 2).toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: generateUUID(),
      title: 'Grocery shopping',
      description: 'Get vegetables and chicken.',
      status: 'done',
      priority: 'medium',
      category: 'personal',
      dueDate: format(subDays(now, 1), 'yyyy-MM-dd'),
      dueTime: null,
      completedAt: subDays(now, 1).toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: generateUUID(),
      title: 'Pay utility bills',
      description: 'Electricity and internet.',
      status: 'done',
      priority: 'high',
      category: 'finance',
      dueDate: format(subDays(now, 3), 'yyyy-MM-dd'),
      dueTime: null,
      completedAt: subDays(now, 3).toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: generateUUID(),
      title: 'Go for a 5k run',
      description: 'Maintain pace under 6 min/km.',
      status: 'done',
      priority: 'medium',
      category: 'health',
      dueDate: format(subDays(now, 2), 'yyyy-MM-dd'),
      dueTime: null,
      completedAt: subDays(now, 2).toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: generateUUID(),
      title: 'Read article on React 19',
      description: 'Focus on the new hooks.',
      status: 'done',
      priority: 'low',
      category: 'learning',
      dueDate: format(subDays(now, 1), 'yyyy-MM-dd'),
      dueTime: null,
      completedAt: subDays(now, 1).toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];

  return tasks;
}

export function seedHabits(): { habits: Habit[]; completions: HabitCompletion[] } {
  const habits: Habit[] = [
    {
      id: generateUUID(),
      name: 'Morning Meditation',
      icon: 'Brain',
      color: '#6366f1',
      frequency: 'daily',
      targetDays: [],
      createdAt: new Date().toISOString(),
    },
    {
      id: generateUUID(),
      name: 'Exercise',
      icon: 'Dumbbell',
      color: '#10b981',
      frequency: 'weekdays',
      targetDays: [1, 2, 3, 4, 5],
      createdAt: new Date().toISOString(),
    },
    {
      id: generateUUID(),
      name: 'Read 30 minutes',
      icon: 'Book',
      color: '#8b5cf6',
      frequency: 'daily',
      targetDays: [],
      createdAt: new Date().toISOString(),
    },
    {
      id: generateUUID(),
      name: 'Drink 8 glasses of water',
      icon: 'Droplets',
      color: '#0ea5e9',
      frequency: 'daily',
      targetDays: [],
      createdAt: new Date().toISOString(),
    },
    {
      id: generateUUID(),
      name: 'Journal',
      icon: 'Pencil',
      color: '#ec4899',
      frequency: 'daily',
      targetDays: [],
      createdAt: new Date().toISOString(),
    },
    {
      id: generateUUID(),
      name: 'Practice Spanish',
      icon: 'Smile',
      color: '#f59e0b',
      frequency: 'weekdays',
      targetDays: [1, 2, 3, 4, 5],
      createdAt: new Date().toISOString(),
    },
  ];

  const completions: HabitCompletion[] = [];
  
  // Generate realistic completions over last 30 days
  for (let i = 0; i < 30; i++) {
    const d = subDays(now, i);
    const dateStr = format(d, 'yyyy-MM-dd');
    const dayOfWeek = d.getDay();
    const isWeekday = dayOfWeek >= 1 && dayOfWeek <= 5;

    // Morning Meditation (~80%)
    if (Math.random() < 0.8) {
      completions.push({
        id: generateUUID(),
        habitId: habits[0].id,
        date: dateStr,
        completedAt: d.toISOString(),
      });
    }

    // Exercise (~70% on weekdays)
    if (isWeekday && Math.random() < 0.7) {
      completions.push({
        id: generateUUID(),
        habitId: habits[1].id,
        date: dateStr,
        completedAt: d.toISOString(),
      });
    }

    // Read 30 minutes (~85%)
    if (Math.random() < 0.85) {
      completions.push({
        id: generateUUID(),
        habitId: habits[2].id,
        date: dateStr,
        completedAt: d.toISOString(),
      });
    }

    // Water (~90%)
    if (Math.random() < 0.9) {
      completions.push({
        id: generateUUID(),
        habitId: habits[3].id,
        date: dateStr,
        completedAt: d.toISOString(),
      });
    }

    // Journal (~60%)
    if (Math.random() < 0.6) {
      completions.push({
        id: generateUUID(),
        habitId: habits[4].id,
        date: dateStr,
        completedAt: d.toISOString(),
      });
    }

    // Practice Spanish (~50% on weekdays)
    if (isWeekday && Math.random() < 0.5) {
      completions.push({
        id: generateUUID(),
        habitId: habits[5].id,
        date: dateStr,
        completedAt: d.toISOString(),
      });
    }
  }

  return { habits, completions };
}

export function seedGoals(): Goal[] {
  return [
    {
      id: generateUUID(),
      title: 'Launch Personal Website',
      description: 'Design and deploy a new portfolio.',
      category: 'career',
      status: 'active',
      targetDate: format(addDays(now, 30), 'yyyy-MM-dd'),
      milestones: [
        { id: generateUUID(), title: 'Design mockups in Figma', completed: true, completedAt: subDays(now, 10).toISOString() },
        { id: generateUUID(), title: 'Develop frontend with React', completed: true, completedAt: subDays(now, 2).toISOString() },
        { id: generateUUID(), title: 'Set up hosting and domain', completed: false, completedAt: null },
        { id: generateUUID(), title: 'Write 3 blog posts', completed: false, completedAt: null },
      ],
      createdAt: subDays(now, 15).toISOString(),
      updatedAt: subDays(now, 2).toISOString(),
    },
    {
      id: generateUUID(),
      title: 'Run a Half Marathon',
      description: 'Complete the city half marathon.',
      category: 'health',
      status: 'active',
      targetDate: format(addDays(now, 60), 'yyyy-MM-dd'),
      milestones: [
        { id: generateUUID(), title: 'Buy proper running gear', completed: true, completedAt: subDays(now, 20).toISOString() },
        { id: generateUUID(), title: 'Run 5k without stopping', completed: true, completedAt: subDays(now, 5).toISOString() },
        { id: generateUUID(), title: 'Run 10k continuously', completed: false, completedAt: null },
        { id: generateUUID(), title: 'Complete a 15k practice run', completed: false, completedAt: null },
        { id: generateUUID(), title: 'Race day!', completed: false, completedAt: null },
      ],
      createdAt: subDays(now, 25).toISOString(),
      updatedAt: subDays(now, 5).toISOString(),
    },
    {
      id: generateUUID(),
      title: 'Complete TypeScript Course',
      description: 'Finish the advanced TS bootcamp.',
      category: 'learning',
      status: 'active',
      targetDate: format(addDays(now, 10), 'yyyy-MM-dd'),
      milestones: [
        { id: generateUUID(), title: 'Basic types and interfaces', completed: true, completedAt: subDays(now, 15).toISOString() },
        { id: generateUUID(), title: 'Generics and utility types', completed: true, completedAt: subDays(now, 8).toISOString() },
        { id: generateUUID(), title: 'Advanced type manipulation', completed: true, completedAt: subDays(now, 1).toISOString() },
        { id: generateUUID(), title: 'Final project', completed: false, completedAt: null },
      ],
      createdAt: subDays(now, 20).toISOString(),
      updatedAt: subDays(now, 1).toISOString(),
    },
    {
      id: generateUUID(),
      title: 'Save $10,000 Emergency Fund',
      description: 'Build a safety net for 6 months of expenses.',
      category: 'financial',
      status: 'paused',
      targetDate: format(addDays(now, 180), 'yyyy-MM-dd'),
      milestones: [
        { id: generateUUID(), title: 'Save $1,000', completed: true, completedAt: subDays(now, 90).toISOString() },
        { id: generateUUID(), title: 'Save $3,000', completed: true, completedAt: subDays(now, 30).toISOString() },
        { id: generateUUID(), title: 'Save $6,000', completed: false, completedAt: null },
        { id: generateUUID(), title: 'Reach $10,000 goal', completed: false, completedAt: null },
      ],
      createdAt: subDays(now, 120).toISOString(),
      updatedAt: subDays(now, 10).toISOString(),
    },
    {
      id: generateUUID(),
      title: 'Read 24 Books This Year',
      description: '2 books per month average.',
      category: 'personal',
      status: 'active',
      targetDate: format(addDays(now, 120), 'yyyy-MM-dd'),
      milestones: [
        { id: generateUUID(), title: 'Read 6 books (Q1)', completed: true, completedAt: subDays(now, 90).toISOString() },
        { id: generateUUID(), title: 'Read 12 books (Q2)', completed: true, completedAt: subDays(now, 30).toISOString() },
        { id: generateUUID(), title: 'Read 18 books (Q3)', completed: false, completedAt: null },
        { id: generateUUID(), title: 'Read 24 books (Q4)', completed: false, completedAt: null },
      ],
      createdAt: subDays(now, 200).toISOString(),
      updatedAt: subDays(now, 30).toISOString(),
    },
  ];
}

export function seedTimeBlocks(): TimeBlock[] {
  const blocks: TimeBlock[] = [];
  
  // Generate blocks for previous week and current week (14 days)
  const currentWeekStart = startOfWeek(now);
  const prevWeekStart = subDays(currentWeekStart, 7);

  for (let i = 0; i < 14; i++) {
    const d = addDays(prevWeekStart, i);
    const dateStr = format(d, 'yyyy-MM-dd');
    const dayOfWeek = d.getDay();
    const isWeekday = dayOfWeek >= 1 && dayOfWeek <= 5;

    if (isWeekday) {
      blocks.push(
        {
          id: generateUUID(),
          title: 'Morning Routine & Exercise',
          category: 'exercise',
          date: dateStr,
          startTime: '07:00',
          endTime: '08:00',
          createdAt: new Date().toISOString(),
        },
        {
          id: generateUUID(),
          title: 'Deep Work: Project coding',
          category: 'deep-work',
          date: dateStr,
          startTime: '09:00',
          endTime: '11:00',
          createdAt: new Date().toISOString(),
        },
        {
          id: generateUUID(),
          title: 'Team Standup',
          category: 'meeting',
          date: dateStr,
          startTime: '11:00',
          endTime: '11:30',
          createdAt: new Date().toISOString(),
        },
        {
          id: generateUUID(),
          title: 'Lunch Break',
          category: 'break',
          date: dateStr,
          startTime: '12:30',
          endTime: '13:30',
          createdAt: new Date().toISOString(),
        },
        {
          id: generateUUID(),
          title: 'Admin & Emails',
          category: 'deep-work',
          date: dateStr,
          startTime: '14:00',
          endTime: '15:00',
          createdAt: new Date().toISOString(),
        },
        {
          id: generateUUID(),
          title: 'Learning / Course',
          category: 'study',
          date: dateStr,
          startTime: '20:00',
          endTime: '21:00',
          createdAt: new Date().toISOString(),
        }
      );
    } else {
      // Weekend schedule
      blocks.push(
        {
          id: generateUUID(),
          title: 'Slow Morning & Reading',
          category: 'personal',
          date: dateStr,
          startTime: '08:30',
          endTime: '10:00',
          createdAt: new Date().toISOString(),
        },
        {
          id: generateUUID(),
          title: 'Long Run',
          category: 'exercise',
          date: dateStr,
          startTime: '10:00',
          endTime: '11:30',
          createdAt: new Date().toISOString(),
        },
        {
          id: generateUUID(),
          title: 'Side Project / Creative',
          category: 'deep-work',
          date: dateStr,
          startTime: '14:00',
          endTime: '16:00',
          createdAt: new Date().toISOString(),
        }
      );
    }
  }

  return blocks;
}

export function seedFocusSessions(): FocusSession[] {
  const sessions: FocusSession[] = [];
  
  // 10 sessions over last 7 days
  for (let i = 0; i < 10; i++) {
    const daysAgo = Math.floor(Math.random() * 7); // 0 to 6
    const d = subDays(now, daysAgo);
    const completedAt = subHours(d, Math.floor(Math.random() * 8) + 1).toISOString(); // Random hour
    
    const duration = [25, 45, 60][Math.floor(Math.random() * 3)];
    // Randomly deduct a few minutes sometimes, or full duration
    const actualMinutes = Math.random() > 0.3 ? duration : duration - Math.floor(Math.random() * 10);
    
    sessions.push({
      id: generateUUID(),
      duration,
      actualMinutes,
      linkedTaskId: null,
      linkedGoalId: null,
      completedAt,
    });
  }

  return sessions;
}

export function seedAll() {
  const profile = seedUserProfile();
  const tasks = seedTasks();
  const { habits, completions: habitCompletions } = seedHabits();
  const goals = seedGoals();
  const timeBlocks = seedTimeBlocks();
  const focusSessions = seedFocusSessions();

  return {
    profile,
    tasks,
    habits,
    habitCompletions,
    goals,
    timeBlocks,
    focusSessions,
  };
}
