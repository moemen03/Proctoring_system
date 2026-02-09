-- Migration: Update schedule system to slot-based with day off

-- Add day_off column to users table (stores the user's weekly day off)
ALTER TABLE users ADD COLUMN IF NOT EXISTS day_off TEXT;

-- Drop old ta_schedules table and create new slot-based one
DROP TABLE IF EXISTS ta_schedules CASCADE;

-- Create new schedules table with slot-based system
CREATE TABLE ta_schedules (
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

-- Create index for better performance
CREATE INDEX idx_ta_schedules_ta_id ON ta_schedules(ta_id);

-- Drop days_off table since day off is now part of user settings
DROP TABLE IF EXISTS days_off CASCADE;

-- Update RLS policies for new table structure
ALTER TABLE ta_schedules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Schedules are viewable by authenticated users" ON ta_schedules
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "TAs can manage own schedules" ON ta_schedules
  FOR ALL TO authenticated
  USING (
    ta_id IN (SELECT id FROM users WHERE auth_id = auth.uid())
    OR EXISTS (SELECT 1 FROM users WHERE auth_id = auth.uid() AND role = 'admin')
  );
