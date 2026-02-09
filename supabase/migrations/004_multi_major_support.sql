-- Migration: Add multi-major support

-- Add major enum type
CREATE TYPE major_enum AS ENUM ('CS', 'Engineering', 'BA', 'BI');

-- Add major column to users table
ALTER TABLE users ADD COLUMN major major_enum DEFAULT 'CS';

-- Add major column to quizzes table
ALTER TABLE quizzes ADD COLUMN major major_enum DEFAULT 'CS';

-- Update RLS policies to restrict checking by major
-- Drop existing policies to recreate them with major restrictions

-- Policy: Users can see all users in their major
DROP POLICY IF EXISTS "Users are viewable by everyone" ON users;
CREATE POLICY "Users viewable by same major" ON users
  FOR SELECT TO authenticated
  USING (major = (SELECT major FROM users WHERE auth_id = auth.uid()));

-- Policy: Quizzes viewable by same major
DROP POLICY IF EXISTS "Quizzes are viewable by everyone" ON quizzes;
CREATE POLICY "Quizzes viewable by same major" ON quizzes
  FOR SELECT TO authenticated
  USING (major = (SELECT major FROM users WHERE auth_id = auth.uid()));

-- Policy: Assignments viewable by same major (via quiz or user)
-- No change needed here if we rely on the underlying tables, but good to be explicit if needed.
-- For now, assignments are linked to quizzes/users which are already protected.
