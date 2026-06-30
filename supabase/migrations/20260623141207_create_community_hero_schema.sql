-- Profiles table extends auth.users with gamification data
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text UNIQUE NOT NULL,
  full_name text,
  avatar_url text,
  points integer NOT NULL DEFAULT 0,
  issues_reported integer NOT NULL DEFAULT 0,
  issues_resolved integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_profiles_public" ON public.profiles
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_own_profile" ON public.profiles
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "update_own_profile" ON public.profiles
  FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Issues table
CREATE TABLE IF NOT EXISTS public.issues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  category text NOT NULL CHECK (category IN ('pothole','garbage','water_leakage','damaged_streetlight')),
  severity integer NOT NULL DEFAULT 5 CHECK (severity >= 1 AND severity <= 10),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','in_progress','resolved')),
  latitude double precision NOT NULL,
  longitude double precision NOT NULL,
  address text,
  image_url text,
  ai_confidence double precision DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.issues ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_issues_all" ON public.issues
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_own_issue" ON public.issues
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own_issue" ON public.issues
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "delete_own_issue" ON public.issues
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Status updates (real-time timeline)
CREATE TABLE IF NOT EXISTS public.status_updates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id uuid NOT NULL REFERENCES public.issues(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  old_status text,
  new_status text NOT NULL,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.status_updates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_status_all" ON public.status_updates
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_status_own" ON public.status_updates
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- Auto-update updated_at on issues
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS issues_updated_at ON public.issues;
CREATE TRIGGER issues_updated_at
  BEFORE UPDATE ON public.issues
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, username, full_name)
  VALUES (
    NEW.id,
    coalesce(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1)),
    NEW.raw_user_meta_data->>'full_name'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Award points when issue resolved
CREATE OR REPLACE FUNCTION public.award_resolve_points()
RETURNS TRIGGER AS $$
BEGIN
  IF (NEW.status = 'resolved' AND (OLD.status IS NULL OR OLD.status <> 'resolved')) THEN
    UPDATE public.profiles
      SET issues_resolved = issues_resolved + 1,
          points = points + 50
      WHERE id = NEW.user_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS issue_resolved_award ON public.issues;
CREATE TRIGGER issue_resolved_award
  AFTER UPDATE ON public.issues
  FOR EACH ROW EXECUTE FUNCTION public.award_resolve_points();

-- Award points for reporting
CREATE OR REPLACE FUNCTION public.award_report_points()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE public.profiles
    SET issues_reported = issues_reported + 1,
        points = points + 10
    WHERE id = NEW.user_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS issue_report_award ON public.issues;
CREATE TRIGGER issue_report_award
  AFTER INSERT ON public.issues
  FOR EACH ROW EXECUTE FUNCTION public.award_report_points();

-- Storage bucket for issue images
INSERT INTO storage.buckets (id, name, public) VALUES ('issues', 'issues', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "read_issue_images" ON storage.objects
  FOR SELECT TO authenticated USING (bucket_id = 'issues');
CREATE POLICY "upload_own_issue_image" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'issues' AND auth.uid() = owner);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_issues_user_id ON public.issues(user_id);
CREATE INDEX IF NOT EXISTS idx_issues_status ON public.issues(status);
CREATE INDEX IF NOT EXISTS idx_issues_category ON public.issues(category);
CREATE INDEX IF NOT EXISTS idx_issues_geom ON public.issues(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_status_updates_issue ON public.status_updates(issue_id);

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.issues;
ALTER PUBLICATION supabase_realtime ADD TABLE public.status_updates;
