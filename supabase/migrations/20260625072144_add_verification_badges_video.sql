-- Community verification: issue upvotes (citizens confirming an issue is real)
CREATE TABLE IF NOT EXISTS public.issue_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id uuid NOT NULL REFERENCES public.issues(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  UNIQUE (issue_id, user_id)
);

ALTER TABLE public.issue_verifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_verifications_all" ON public.issue_verifications
  FOR SELECT TO authenticated, anon USING (true);
CREATE POLICY "insert_own_verification" ON public.issue_verifications
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "delete_own_verification" ON public.issue_verifications
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS issue_verifications_issue_id_idx ON public.issue_verifications (issue_id);

-- Add verification count + video support to issues
ALTER TABLE public.issues ADD COLUMN IF NOT EXISTS verification_count int DEFAULT 0;
ALTER TABLE public.issues ADD COLUMN IF NOT EXISTS video_url text;

-- Auto-maintain verification_count via trigger
CREATE OR REPLACE FUNCTION public.update_verification_count()
RETURNS TRIGGER AS $$
BEGIN
  IF (TG_OP = 'INSERT') THEN
    UPDATE public.issues SET verification_count = verification_count + 1 WHERE id = NEW.issue_id;
    RETURN NEW;
  ELSIF (TG_OP = 'DELETE') THEN
    UPDATE public.issues SET verification_count = GREATEST(0, verification_count - 1) WHERE id = OLD.issue_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_verification_change ON public.issue_verifications;
CREATE TRIGGER on_verification_change
  AFTER INSERT OR DELETE ON public.issue_verifications
  FOR EACH ROW EXECUTE FUNCTION public.update_verification_count();

-- Gamification: badges table (earned achievements)
CREATE TABLE IF NOT EXISTS public.badges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  badge_type text NOT NULL,
  earned_at timestamptz DEFAULT now(),
  UNIQUE (user_id, badge_type)
);

ALTER TABLE public.badges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_badges_all" ON public.badges
  FOR SELECT TO authenticated, anon USING (true);
CREATE POLICY "insert_own_badge" ON public.badges
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS badges_user_id_idx ON public.badges (user_id);
