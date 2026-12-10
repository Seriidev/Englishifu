-- Shared rate-limit buckets, email confirmation, and admin one-time codes.
-- Safe to re-run.

CREATE TABLE IF NOT EXISTS request_limits (
  bucket_key TEXT NOT NULL,
  window_start TIMESTAMPTZ NOT NULL,
  hits INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (bucket_key, window_start)
);

ALTER TABLE app_users
  ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT true;

CREATE TABLE IF NOT EXISTS admin_mfa (
  id INTEGER PRIMARY KEY DEFAULT 1,
  totp_secret TEXT,
  enabled BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT admin_mfa_singleton CHECK (id = 1)
);
