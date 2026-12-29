-- For the people who run Besa7a. The admin panel reads totals from `days`, never someone's own rows.

ALTER TABLE accounts ADD COLUMN admin boolean NOT NULL DEFAULT false;
-- Only someone who can sign in can be an admin.
ALTER TABLE accounts ADD CHECK (NOT admin OR email IS NOT NULL);

-- 'admin' opens the admin panel and nothing else, and ends after half a day.
ALTER TABLE sessions DROP CONSTRAINT sessions_scope_check;
ALTER TABLE sessions ADD CHECK (scope IN ('full', 'health', 'admin'));

-- Messages for everyone, on top of the first page of the app.
CREATE TABLE notices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- One text per language.
  texts jsonb NOT NULL,
  -- The last day people see it. Empty: until it is deleted.
  until date,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Dishes that nobody is offered for now. The list of dishes itself is in packages/core.
CREATE TABLE dishes_off (
  dish text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Who did what in the admin panel. Kept for a year.
CREATE TABLE admin_log (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  at timestamptz NOT NULL DEFAULT now(),
  -- The email, as it was: the line stays when the account is gone.
  admin text NOT NULL,
  action text NOT NULL,
  detail text
);

-- The figures look at the last month only, and the newest people come first.
CREATE INDEX days_date ON days (date);
CREATE INDEX accounts_created_at ON accounts (created_at);
