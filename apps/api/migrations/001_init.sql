-- Four small tables. Everything a person owns hangs off `accounts` and goes with it when deleted.

CREATE TABLE accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- Both stay empty until someone chooses to keep their plan with an email.
  email text UNIQUE,
  password_hash text,
  profile jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((email IS NULL) = (password_hash IS NULL))
);

CREATE TABLE sessions (
  -- SHA-256 of the token: a leaked table cannot be used to sign in.
  token_hash bytea PRIMARY KEY,
  account_id uuid NOT NULL REFERENCES accounts ON DELETE CASCADE,
  -- 'full' for the app; 'health' for a key that can only add daily numbers.
  scope text NOT NULL DEFAULT 'full' CHECK (scope IN ('full', 'health')),
  created_at timestamptz NOT NULL DEFAULT now(),
  used_on date NOT NULL DEFAULT current_date
);
CREATE INDEX sessions_account ON sessions (account_id);

-- One row per person per day: what the watch said, how they felt, what they did and ate.
CREATE TABLE days (
  account_id uuid NOT NULL REFERENCES accounts ON DELETE CASCADE,
  date date NOT NULL,
  sleep_minutes integer,
  resting_hr real,
  hrv_ms real,
  steps integer,
  active_kcal real,
  sport_minutes integer,
  weight_kg real,
  feel text,
  workout jsonb,
  meals jsonb NOT NULL DEFAULT '{}',
  synced_at timestamptz,
  PRIMARY KEY (account_id, date)
);
