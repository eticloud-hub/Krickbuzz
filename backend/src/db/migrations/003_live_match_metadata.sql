-- Migration 003: Add live match metadata columns from CricketData API
-- Expand-only, idempotent and backwards-compatible with existing rows.

ALTER TABLE matches ADD COLUMN IF NOT EXISTS match_type TEXT;
ALTER TABLE matches ADD COLUMN IF NOT EXISTS status_text TEXT;
ALTER TABLE matches ADD COLUMN IF NOT EXISTS venue TEXT;
ALTER TABLE matches ADD COLUMN IF NOT EXISTS date_time_gmt TIMESTAMPTZ;
ALTER TABLE matches ADD COLUMN IF NOT EXISTS score JSONB;
ALTER TABLE matches ADD COLUMN IF NOT EXISTS match_started BOOLEAN;
ALTER TABLE matches ADD COLUMN IF NOT EXISTS match_ended BOOLEAN;

CREATE INDEX IF NOT EXISTS idx_matches_status_source_date
  ON matches (status, source, date_time_gmt ASC NULLS LAST);
