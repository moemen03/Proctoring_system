-- Quiz Proctor Assignment System - Full Database Schema
-- This file consolidates all previous migrations into a single source of truth.
-- Run this in your Supabase SQL Editor.

-- 1. Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Create Types
DROP TYPE IF EXISTS major_enum CASCADE;
CREATE TYPE major_enum AS ENUM ('CS', 'Engineering', 'BA', 'BI');

-- 3. Create Tables

-- Users table (TAs and Admins)
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  auth_id UUID UNIQUE, -- Linked to Supabase Auth
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  role TEXT CHECK (role IN ('admin', 'ta')) DEFAULT 'ta',
  major major_enum DEFAULT 'CS',
  max_assignments INTEGER DEFAULT 10,
  day_off TEXT, -- Stores weekly day off (e.g., 'Friday')
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Quizzes table
CREATE TABLE IF NOT EXISTS quizzes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  course_name TEXT NOT NULL,
  date DATE NOT NULL,
  start_time TIME NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 60,
  status TEXT CHECK (status IN ('upcoming', 'in_progress', 'completed', 'cancelled')) DEFAULT 'upcoming',
  min_proctors INTEGER DEFAULT 1,
  major major_enum DEFAULT 'CS',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Locations table
CREATE TABLE IF NOT EXISTS locations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  quiz_id UUID REFERENCES quizzes(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  capacity INTEGER
);

-- TA Schedules table (Slot-based)
CREATE TABLE IF NOT EXISTS ta_schedules (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ta_id UUID REFERENCES users(id) ON DELETE CASCADE,
  day_of_week TEXT NOT NULL CHECK (day_of_week IN ('Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday')),
  slot_number INTEGER NOT NULL CHECK (slot_number >= 1 AND slot_number <= 10),
  course_name TEXT NOT NULL,
  course_type TEXT CHECK (course_type IN ('Lecture', 'Lab', 'Tutorial', 'Research', 'Meeting', 'Office Hours')) DEFAULT 'Lecture',
  location TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(ta_id, day_of_week, slot_number)
);

-- Assignments table
CREATE TABLE IF NOT EXISTS assignments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  quiz_id UUID REFERENCES quizzes(id) ON DELETE CASCADE,
  ta_id UUID REFERENCES users(id) ON DELETE CASCADE,
  location_id UUID REFERENCES locations(id) ON DELETE CASCADE,
  status TEXT CHECK (status IN ('assigned', 'confirmed', 'completed')) DEFAULT 'assigned',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(quiz_id, ta_id)
);

-- 4. Create Indexes
CREATE INDEX IF NOT EXISTS idx_users_auth_id ON users(auth_id);
CREATE INDEX IF NOT EXISTS idx_quizzes_date ON quizzes(date);
CREATE INDEX IF NOT EXISTS idx_ta_schedules_ta_id ON ta_schedules(ta_id);
CREATE INDEX IF NOT EXISTS idx_assignments_quiz_id ON assignments(quiz_id);
CREATE INDEX IF NOT EXISTS idx_assignments_ta_id ON assignments(ta_id);

-- 5. Functions & Triggers

-- Function to handle new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  major_val major_enum;
  name_val text;
BEGIN
  -- Extract and cast major safely, default to CS
  BEGIN
    major_val := (NEW.raw_user_meta_data->>'major')::major_enum;
  EXCEPTION WHEN OTHERS THEN
    major_val := 'CS'::major_enum;
  END;

  -- Default to CS if null
  IF major_val IS NULL THEN
    major_val := 'CS'::major_enum;
  END IF;

  -- Extract name
  name_val := COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1));

  INSERT INTO public.users (
    auth_id, 
    email, 
    name, 
    role, 
    major
  )
  VALUES (
    NEW.id, 
    NEW.email, 
    name_val, 
    'ta', -- Default role
    major_val
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Trigger for new user signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 6. Row Level Security (RLS) Policies

-- Enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE ta_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE assignments ENABLE ROW LEVEL SECURITY;

-- Drop existing policies to ensure clean state
DROP POLICY IF EXISTS "Users viewable by same major" ON users;
DROP POLICY IF EXISTS "Users are viewable by everyone" ON users;
DROP POLICY IF EXISTS "Users are viewable by authenticated users" ON users;
DROP POLICY IF EXISTS "Admins can manage users" ON users;

DROP POLICY IF EXISTS "Quizzes viewable by same major" ON quizzes;
DROP POLICY IF EXISTS "Quizzes are viewable by everyone" ON quizzes;
DROP POLICY IF EXISTS "Quizzes are viewable by authenticated users" ON quizzes;
DROP POLICY IF EXISTS "Admins can manage quizzes" ON quizzes;

DROP POLICY IF EXISTS "Locations are viewable by authenticated users" ON locations;
DROP POLICY IF EXISTS "Admins can manage locations" ON locations;

DROP POLICY IF EXISTS "Schedules are viewable by authenticated users" ON ta_schedules;
DROP POLICY IF EXISTS "TAs can manage own schedules" ON ta_schedules;

DROP POLICY IF EXISTS "Assignments are viewable by authenticated users" ON assignments;
DROP POLICY IF EXISTS "Admins can manage assignments" ON assignments;

-- Helper Functions to avoid Infinite Recursion in RLS
CREATE OR REPLACE FUNCTION public.get_my_major()
RETURNS major_enum 
LANGUAGE sql SECURITY DEFINER SET search_path = public STABLE
AS $$
  SELECT major FROM users WHERE auth_id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean 
LANGUAGE sql SECURITY DEFINER SET search_path = public STABLE
AS $$
  SELECT EXISTS (SELECT 1 FROM users WHERE auth_id = auth.uid() AND role = 'admin');
$$;

-- Define Policies

-- Users: Viewable by same major (Admins see their major's TAs, TAs see their major's admins/TAs)
CREATE POLICY "Users viewable by same major" ON users
  FOR SELECT TO authenticated
  USING (
    major = get_my_major()
    OR 
    auth_id = auth.uid() 
  );

-- Users: Admins can insert/update/delete users (in their major)
-- Note: 'is_admin()' avoids recursion when checking this policy
CREATE POLICY "Admins can manage users" ON users
  FOR ALL TO authenticated
  USING (
    is_admin()
  );

-- Quizzes: Viewable by same major
CREATE POLICY "Quizzes viewable by same major" ON quizzes
  FOR SELECT TO authenticated
  USING (
    major = get_my_major()
  );

-- Quizzes: Admins can manage quizzes
CREATE POLICY "Admins can manage quizzes" ON quizzes
  FOR ALL TO authenticated
  USING (
    is_admin()
  );

-- Locations: Viewable by all
CREATE POLICY "Locations are viewable by authenticated users" ON locations
  FOR SELECT TO authenticated USING (true);

-- Locations: Admins can manage
CREATE POLICY "Admins can manage locations" ON locations
  FOR ALL TO authenticated
  USING (
    is_admin()
  );

-- Schedules: Viewable by authenticated users
CREATE POLICY "Schedules are viewable by authenticated users" ON ta_schedules
  FOR SELECT TO authenticated USING (true);

-- Schedules: TAs manage own, Admins manage all
CREATE POLICY "TAs can manage own schedules" ON ta_schedules
  FOR ALL TO authenticated
  USING (
    ta_id IN (SELECT id FROM users WHERE auth_id = auth.uid())
    OR is_admin()
  );

-- Assignments: Viewable by all
CREATE POLICY "Assignments are viewable by authenticated users" ON assignments
  FOR SELECT TO authenticated USING (true);

-- Assignments: Admins manage
CREATE POLICY "Admins can manage assignments" ON assignments
  FOR ALL TO authenticated
  USING (
    is_admin()
  );

-- 7. Sample Data (Optional - useful for resetting)
-- Only insert if table is empty
INSERT INTO users (email, name, role, major)
SELECT 'admin@giu-uni.de', 'Admin CS', 'admin', 'CS'
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'admin@giu-uni.de');
