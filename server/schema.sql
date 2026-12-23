-- Le plan ne contient que les champs explicitement partagés.
CREATE TABLE IF NOT EXISTS members (
  id TEXT PRIMARY KEY NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  plan TEXT CHECK (plan IS NULL OR json_valid(plan)),
  updated INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS invites (
  owner TEXT PRIMARY KEY NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  code_hash TEXT NOT NULL UNIQUE,
  expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS invites_expiry ON invites(expires);

-- L'ordre canonique représente un seul accord pour les deux sens.
CREATE TABLE IF NOT EXISTS pairs (
  id TEXT PRIMARY KEY NOT NULL,
  a TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  b TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  CHECK (a < b),
  UNIQUE (a,b)
);
CREATE INDEX IF NOT EXISTS pairs_b ON pairs(b);

CREATE TABLE IF NOT EXISTS comments (
  id TEXT PRIMARY KEY NOT NULL,
  pair_id TEXT NOT NULL REFERENCES pairs(id) ON DELETE CASCADE,
  author TEXT NOT NULL,
  owner TEXT NOT NULL,
  session TEXT NOT NULL,
  text TEXT NOT NULL,
  created INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS comments_pair ON comments(pair_id);
CREATE INDEX IF NOT EXISTS comments_session ON comments(owner,session);

CREATE TABLE IF NOT EXISTS quotas (
  bucket TEXT PRIMARY KEY NOT NULL,
  expires INTEGER NOT NULL,
  hits INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS quotas_expiry ON quotas(expires);
