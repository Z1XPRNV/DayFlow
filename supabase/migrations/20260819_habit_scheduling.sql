-- ==============================================================================
-- ZENINFLOW — HABIT SCHEDULING & PLANNER OVERRIDES MIGRATION
-- Migration: 20260819_habit_scheduling.sql
-- Description: Add scheduling fields to habits and habit schedule overrides table
-- ==============================================================================

-- 1. Add scheduling columns to habits table
ALTER TABLE public.habits
  ADD COLUMN IF NOT EXISTS description TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS start_date DATE DEFAULT CURRENT_DATE,
  ADD COLUMN IF NOT EXISTS end_date DATE,
  ADD COLUMN IF NOT EXISTS duration_preset TEXT DEFAULT 'none',
  ADD COLUMN IF NOT EXISTS preferred_time TEXT,
  ADD COLUMN IF NOT EXISTS duration_minutes INTEGER DEFAULT 45,
  ADD COLUMN IF NOT EXISTS add_to_planner BOOLEAN DEFAULT TRUE;

-- 2. Create habit schedule overrides table (for individual occurrence modifications)
CREATE TABLE IF NOT EXISTS public.habit_overrides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  habit_id UUID NOT NULL REFERENCES public.habits(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  original_date DATE,
  start_time TEXT,
  end_time TEXT,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_habit_override UNIQUE (user_id, habit_id, date)
);

-- 3. Enable RLS on habit_overrides
ALTER TABLE public.habits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.habit_overrides ENABLE ROW LEVEL SECURITY;

-- 4. RLS Policies for habit_overrides
DROP POLICY IF EXISTS "Users can view their own habit overrides" ON public.habit_overrides;
CREATE POLICY "Users can view their own habit overrides"
  ON public.habit_overrides FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own habit overrides" ON public.habit_overrides;
CREATE POLICY "Users can insert their own habit overrides"
  ON public.habit_overrides FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own habit overrides" ON public.habit_overrides;
CREATE POLICY "Users can update their own habit overrides"
  ON public.habit_overrides FOR UPDATE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own habit overrides" ON public.habit_overrides;
CREATE POLICY "Users can delete their own habit overrides"
  ON public.habit_overrides FOR DELETE
  USING (auth.uid() = user_id);

-- 5. Performance Index
CREATE INDEX IF NOT EXISTS idx_habit_overrides_user_date ON public.habit_overrides(user_id, date);
