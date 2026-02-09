-- Cleanup Script
-- Run this BEFORE running 000_full_schema.sql if you want a fresh start.
-- WARNING: This will delete ALL data.

DROP TABLE IF EXISTS assignments CASCADE;
DROP TABLE IF EXISTS ta_schedules CASCADE;
DROP TABLE IF EXISTS locations CASCADE;
DROP TABLE IF EXISTS quizzes CASCADE;
DROP TABLE IF EXISTS days_off CASCADE; -- Ensuring old table is gone
DROP TABLE IF EXISTS users CASCADE;

DROP TYPE IF EXISTS major_enum CASCADE;
DROP TYPE IF EXISTS day_enum CASCADE; -- Check if any old types exist

-- Drop functions and triggers
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;
