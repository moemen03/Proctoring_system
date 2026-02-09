-- Quiz Proctor Assignment System Database Schema
-- Run this in your Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table (TAs and Admins)
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  role TEXT CHECK (role IN ('admin', 'ta')) DEFAULT 'ta',
  max_assignments INTEGER DEFAULT 10,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Quizzes table
CREATE TABLE quizzes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  course_name TEXT NOT NULL,
  date DATE NOT NULL,
  start_time TIME NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 60,
  status TEXT CHECK (status IN ('upcoming', 'in_progress', 'completed', 'cancelled')) DEFAULT 'upcoming',
  min_proctors INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Locations table
CREATE TABLE locations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  quiz_id UUID REFERENCES quizzes(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  capacity INTEGER
);

-- TA Schedules table (weekly availability)
CREATE TABLE ta_schedules (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ta_id UUID REFERENCES users(id) ON DELETE CASCADE,
  day_of_week INTEGER CHECK (day_of_week BETWEEN 0 AND 6), -- 0=Sunday, 6=Saturday
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Days Off table
CREATE TABLE days_off (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ta_id UUID REFERENCES users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Assignments table
CREATE TABLE assignments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  quiz_id UUID REFERENCES quizzes(id) ON DELETE CASCADE,
  ta_id UUID REFERENCES users(id) ON DELETE CASCADE,
  location_id UUID REFERENCES locations(id) ON DELETE CASCADE,
  status TEXT CHECK (status IN ('assigned', 'confirmed', 'completed')) DEFAULT 'assigned',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(quiz_id, ta_id)
);

-- Create indexes for better performance
CREATE INDEX idx_quizzes_date ON quizzes(date);
CREATE INDEX idx_ta_schedules_ta_id ON ta_schedules(ta_id);
CREATE INDEX idx_days_off_ta_id ON days_off(ta_id);
CREATE INDEX idx_days_off_date ON days_off(date);
CREATE INDEX idx_assignments_quiz_id ON assignments(quiz_id);
CREATE INDEX idx_assignments_ta_id ON assignments(ta_id);

-- Insert sample data for testing
INSERT INTO users (email, name, role) VALUES
  ('admin@university.edu', 'Admin User', 'admin'),
  ('ta1@university.edu', 'Ahmed Hassan', 'ta'),
  ('ta2@university.edu', 'Sara Mohamed', 'ta'),
  ('ta3@university.edu', 'Mohamed Ali', 'ta'),
  ('ta4@university.edu', 'Fatima Ibrahim', 'ta');

-- Sample quiz
INSERT INTO quizzes (course_name, date, start_time, duration_minutes, min_proctors) VALUES
  ('CS101 - Introduction to Programming', '2026-02-15', '09:00', 90, 2),
  ('MATH201 - Calculus II', '2026-02-15', '14:00', 120, 3),
  ('PHYS101 - Physics I', '2026-02-20', '10:00', 60, 2);
