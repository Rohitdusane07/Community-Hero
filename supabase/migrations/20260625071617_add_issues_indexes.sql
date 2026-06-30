-- Add index on created_at for faster ORDER BY on issues list
CREATE INDEX IF NOT EXISTS issues_created_at_idx ON public.issues (created_at DESC);
CREATE INDEX IF NOT EXISTS issues_status_idx ON public.issues (status);
CREATE INDEX IF NOT EXISTS issues_category_idx ON public.issues (category);
