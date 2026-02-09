-- Fair Invigilation Assignment System - Database Extensions
-- Run this in your Supabase SQL Editor

-- 1. Create ta_excuses table for managing TA workload reductions
CREATE TABLE IF NOT EXISTS ta_excuses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ta_id UUID REFERENCES users(id) ON DELETE CASCADE,
  excuse_type TEXT CHECK (excuse_type IN ('grading', 'research', 'administrative', 'medical', 'personal')) NOT NULL,
  description TEXT,
  start_date DATE NOT NULL,
  end_date DATE,  -- NULL means ongoing
  workload_reduction INTEGER DEFAULT 20 CHECK (workload_reduction >= 0 AND workload_reduction <= 100),
  approved_by UUID REFERENCES users(id),
  approved_at TIMESTAMPTZ DEFAULT NOW(),
  status TEXT CHECK (status IN ('active', 'expired', 'revoked')) DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Add weight column to quizzes table
ALTER TABLE quizzes ADD COLUMN IF NOT EXISTS weight DECIMAL(3,1) DEFAULT 1.0;

-- 3. Add weight_multiplier column to locations table
ALTER TABLE locations ADD COLUMN IF NOT EXISTS weight_multiplier DECIMAL(3,2) DEFAULT 1.0;

-- 4. Add workload tracking columns to users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS total_workload_points DECIMAL(6,2) DEFAULT 0.0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS target_workload DECIMAL(6,2) DEFAULT 14.0;

-- 5. Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_ta_excuses_ta_id ON ta_excuses(ta_id);
CREATE INDEX IF NOT EXISTS idx_ta_excuses_status ON ta_excuses(status);
CREATE INDEX IF NOT EXISTS idx_ta_excuses_dates ON ta_excuses(start_date, end_date);

-- 6. Enable RLS on ta_excuses
ALTER TABLE ta_excuses ENABLE ROW LEVEL SECURITY;

-- 7. RLS Policies for ta_excuses

-- Drop existing policies if any
DROP POLICY IF EXISTS "Excuses viewable by owner and admins" ON ta_excuses;
DROP POLICY IF EXISTS "Admins can manage excuses" ON ta_excuses;

-- Excuses: Viewable by the TA (own) and admins
CREATE POLICY "Excuses viewable by owner and admins" ON ta_excuses
  FOR SELECT TO authenticated
  USING (
    ta_id IN (SELECT id FROM users WHERE auth_id = auth.uid())
    OR is_admin()
  );

-- Excuses: Only admins can insert/update/delete
CREATE POLICY "Admins can manage excuses" ON ta_excuses
  FOR ALL TO authenticated
  USING (
    is_admin()
  );

-- 8. Function to calculate weighted workload for a TA
CREATE OR REPLACE FUNCTION calculate_ta_workload(ta_id_param UUID)
RETURNS DECIMAL(6,2) AS $$
DECLARE
  total_weight DECIMAL(6,2);
BEGIN
  SELECT COALESCE(SUM(
    COALESCE(q.weight, 1.0) * COALESCE(l.weight_multiplier, 1.0)
  ), 0.0)
  INTO total_weight
  FROM assignments a
  JOIN quizzes q ON a.quiz_id = q.id
  LEFT JOIN locations l ON a.location_id = l.id
  WHERE a.ta_id = ta_id_param;
  
  RETURN total_weight;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 9. Function to get active excuse reduction for a TA
CREATE OR REPLACE FUNCTION get_excuse_reduction(ta_id_param UUID, check_date DATE DEFAULT CURRENT_DATE)
RETURNS INTEGER AS $$
DECLARE
  total_reduction INTEGER;
BEGIN
  SELECT COALESCE(SUM(workload_reduction), 0)
  INTO total_reduction
  FROM ta_excuses
  WHERE ta_id = ta_id_param
    AND status = 'active'
    AND start_date <= check_date
    AND (end_date IS NULL OR end_date >= check_date);
  
  -- Cap at 80% reduction max
  RETURN LEAST(total_reduction, 80);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 10. Function to recalculate all TA workloads (can be called periodically or after assignments)
CREATE OR REPLACE FUNCTION recalculate_all_workloads()
RETURNS void AS $$
BEGIN
  UPDATE users
  SET total_workload_points = calculate_ta_workload(id)
  WHERE role = 'ta';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 11. Trigger to auto-update workload when assignments change
CREATE OR REPLACE FUNCTION update_ta_workload_on_assignment()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN
    UPDATE users 
    SET total_workload_points = calculate_ta_workload(NEW.ta_id)
    WHERE id = NEW.ta_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE users 
    SET total_workload_points = calculate_ta_workload(OLD.ta_id)
    WHERE id = OLD.ta_id;
    RETURN OLD;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_assignment_change ON assignments;
CREATE TRIGGER on_assignment_change
  AFTER INSERT OR UPDATE OR DELETE ON assignments
  FOR EACH ROW EXECUTE FUNCTION update_ta_workload_on_assignment();

-- 12. Run initial workload calculation for existing assignments
SELECT recalculate_all_workloads();
