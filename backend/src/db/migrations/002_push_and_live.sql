-- Migration 002: Add push_subscriptions table and live match source tracking
-- Run idempotently

-- Create push_subscriptions table
CREATE TABLE IF NOT EXISTS push_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NULL REFERENCES users(id) ON DELETE CASCADE,
  match_id TEXT NOT NULL,
  endpoint TEXT UNIQUE NOT NULL,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for fast lookup by match_id
CREATE INDEX IF NOT EXISTS idx_push_subscriptions_match_id ON push_subscriptions(match_id);

-- Add source column to matches table (optional per requirements)
-- This ALTER adds 'source' column if it doesn't already exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'matches' AND column_name = 'source'
  ) THEN
    ALTER TABLE matches ADD COLUMN source TEXT NOT NULL DEFAULT 'simulator';
  END IF;
END $$;

-- Add comment on source column
COMMENT ON COLUMN matches.source IS 'Source of match data: ''simulator'' | ''live_api''';