-- Sign-in attempts per address, shared by every copy of the API. Losing them in a crash is fine,
-- so the table is unlogged, which makes it cheap to write.
CREATE UNLOGGED TABLE attempts (
  id bytea PRIMARY KEY,
  hits integer NOT NULL,
  until timestamptz NOT NULL
);
CREATE INDEX attempts_until ON attempts (until);
CREATE INDEX sessions_used_on ON sessions (used_on);
