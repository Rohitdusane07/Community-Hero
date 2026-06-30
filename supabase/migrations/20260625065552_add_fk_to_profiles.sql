-- Add FK from issues.user_id to profiles.id so PostgREST can resolve the 
-- reporter:profiles(...) join in the client query
ALTER TABLE public.issues
  DROP CONSTRAINT IF EXISTS issues_user_id_fkey;

ALTER TABLE public.issues
  ADD CONSTRAINT issues_user_id_profiles_fkey
  FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

-- Same for status_updates
ALTER TABLE public.status_updates
  DROP CONSTRAINT IF EXISTS status_updates_user_id_fkey;

ALTER TABLE public.status_updates
  ADD CONSTRAINT status_updates_user_id_profiles_fkey
  FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
