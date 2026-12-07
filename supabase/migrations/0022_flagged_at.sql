-- Add flagged_at timestamp to review_flags and expose via v_flags_public
-- Purpose: enables "Latest" sort on the flags feed.
-- Existing rows receive the migration timestamp (no historical data available).
-- New flags get their actual insertion time via DEFAULT now().

-- 1. Add column ───────────────────────────────────────────────────────────────
ALTER TABLE public.review_flags
  ADD COLUMN IF NOT EXISTS flagged_at timestamptz NOT NULL DEFAULT now();

-- 2. Recreate v_flags_public to include flagged_at ───────────────────────────
-- CREATE OR REPLACE is safe here: only adding a column, not changing existing ones.
CREATE OR REPLACE VIEW public.v_flags_public
WITH (security_invoker = false) AS
  SELECT
    id,
    subject_type,
    subject_id,
    flag_type,
    rule_id,
    rule_version,
    inputs,
    computed_value,
    threshold,
    public_text,
    source_document_id,
    reviewed_at,
    flagged_at
  FROM public.review_flags
  WHERE status = 'published';

GRANT SELECT ON public.v_flags_public TO anon, authenticated;
