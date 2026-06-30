-- Allow public read access to issues (civic issue data is publicly readable)
DROP POLICY IF EXISTS "select_issues_all" ON public.issues;
CREATE POLICY "select_issues_all" ON public.issues
  FOR SELECT TO authenticated, anon USING (true);

-- Allow public read of profiles for leaderboard
DROP POLICY IF EXISTS "select_profiles_public" ON public.profiles;
CREATE POLICY "select_profiles_public" ON public.profiles
  FOR SELECT TO authenticated, anon USING (true);

-- Allow public read of status updates
DROP POLICY IF EXISTS "select_status_all" ON public.status_updates;
CREATE POLICY "select_status_all" ON public.status_updates
  FOR SELECT TO authenticated, anon USING (true);
