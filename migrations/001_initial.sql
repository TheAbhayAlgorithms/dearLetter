CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  backup_email text,
  timezone text NOT NULL,
  email_verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS letters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title text,
  encrypted_body jsonb NOT NULL,
  encrypted_data_key jsonb NOT NULL,
  delivery_date date NOT NULL,
  timezone text NOT NULL,
  send_at_utc timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'draft',
  written_at timestamptz,
  sealed_at timestamptz,
  sent_at timestamptz,
  attempt_count integer NOT NULL DEFAULT 0,
  last_error text,
  idempotency_key text UNIQUE NOT NULL,
  next_attempt_at timestamptz
);

CREATE TABLE IF NOT EXISTS delivery_events (
  letter_id uuid NOT NULL REFERENCES letters(id) ON DELETE CASCADE,
  provider_message_id text,
  event text NOT NULL,
  timestamp timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS auth_tokens (
  hashed_token text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  purpose text NOT NULL,
  payload jsonb,
  expires_at timestamptz NOT NULL,
  used_at timestamptz
);

ALTER TABLE auth_tokens ADD COLUMN IF NOT EXISTS payload jsonb;

CREATE INDEX IF NOT EXISTS letters_due_idx
  ON letters(status, send_at_utc, next_attempt_at);

CREATE TABLE IF NOT EXISTS worker_health (
  name text PRIMARY KEY,
  last_ran_at timestamptz NOT NULL
);
