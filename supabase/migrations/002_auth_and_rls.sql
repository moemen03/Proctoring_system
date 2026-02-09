-- Add auth_id column to link Supabase Auth users to public.users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS auth_id UUID UNIQUE;

-- Create index for auth_id lookups
CREATE INDEX IF NOT EXISTS idx_users_auth_id ON users(auth_id);

-- Function to handle new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (auth_id, email, name, role)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)), 'ta');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to automatically create user profile on signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Row Level Security Policies

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE ta_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE days_off ENABLE ROW LEVEL SECURITY;
ALTER TABLE assignments ENABLE ROW LEVEL SECURITY;

-- Users: Anyone authenticated can view users
CREATE POLICY "Users are viewable by authenticated users" ON users
  FOR SELECT TO authenticated USING (true);

-- Users: Only admins can insert/update/delete users
CREATE POLICY "Admins can manage users" ON users
  FOR ALL TO authenticated
  USING (
    EXISTS (SELECT 1 FROM users WHERE auth_id = auth.uid() AND role = 'admin')
  );

-- Quizzes: All authenticated users can view
CREATE POLICY "Quizzes are viewable by authenticated users" ON quizzes
  FOR SELECT TO authenticated USING (true);

-- Quizzes: Only admins can create/update/delete
CREATE POLICY "Admins can manage quizzes" ON quizzes
  FOR ALL TO authenticated
  USING (
    EXISTS (SELECT 1 FROM users WHERE auth_id = auth.uid() AND role = 'admin')
  );

-- Locations: All authenticated users can view
CREATE POLICY "Locations are viewable by authenticated users" ON locations
  FOR SELECT TO authenticated USING (true);

-- Locations: Only admins can manage
CREATE POLICY "Admins can manage locations" ON locations
  FOR ALL TO authenticated
  USING (
    EXISTS (SELECT 1 FROM users WHERE auth_id = auth.uid() AND role = 'admin')
  );

-- TA Schedules: All authenticated can view
CREATE POLICY "Schedules are viewable by authenticated users" ON ta_schedules
  FOR SELECT TO authenticated USING (true);

-- TA Schedules: TAs can manage their own, admins can manage all
CREATE POLICY "TAs can manage own schedules" ON ta_schedules
  FOR ALL TO authenticated
  USING (
    ta_id IN (SELECT id FROM users WHERE auth_id = auth.uid())
    OR EXISTS (SELECT 1 FROM users WHERE auth_id = auth.uid() AND role = 'admin')
  );

-- Days Off: All authenticated can view
CREATE POLICY "Days off are viewable by authenticated users" ON days_off
  FOR SELECT TO authenticated USING (true);

-- Days Off: TAs can manage their own, admins can manage all
CREATE POLICY "TAs can manage own days off" ON days_off
  FOR ALL TO authenticated
  USING (
    ta_id IN (SELECT id FROM users WHERE auth_id = auth.uid())
    OR EXISTS (SELECT 1 FROM users WHERE auth_id = auth.uid() AND role = 'admin')
  );

-- Assignments: All authenticated can view
CREATE POLICY "Assignments are viewable by authenticated users" ON assignments
  FOR SELECT TO authenticated USING (true);

-- Assignments: Only admins can create/delete assignments
CREATE POLICY "Admins can manage assignments" ON assignments
  FOR ALL TO authenticated
  USING (
    EXISTS (SELECT 1 FROM users WHERE auth_id = auth.uid() AND role = 'admin')
  );
