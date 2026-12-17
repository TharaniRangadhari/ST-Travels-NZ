// Database schema, applied in order. Never edit a migration that has shipped: add a new one.
// Times are ISO-8601 UTC strings; money is integer cents.

export const migrations: { id: number; name: string; sql: string }[] = [
  {
    id: 1,
    name: "initial schema",
    sql: `
CREATE TABLE counters (prefix TEXT PRIMARY KEY, value INTEGER NOT NULL);

CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('client','advisor')),
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX sessions_user ON sessions(user_id);

CREATE TABLE enquiries (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  contact_name TEXT NOT NULL,
  contact_email TEXT NOT NULL COLLATE NOCASE,
  contact_phone TEXT,
  destination TEXT NOT NULL,
  depart_date TEXT NOT NULL,
  return_date TEXT NOT NULL,
  budget_cents INTEGER,
  notes TEXT,
  source TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','quoting','quoted','closed')),
  assigned_to TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX enquiries_status ON enquiries(status, created_at);
CREATE INDEX enquiries_email ON enquiries(contact_email);

CREATE TABLE enquiry_travellers (
  id INTEGER PRIMARY KEY,
  enquiry_id TEXT NOT NULL REFERENCES enquiries(id) ON DELETE CASCADE,
  given_names TEXT NOT NULL,
  surname TEXT NOT NULL,
  dob TEXT,
  passport_expiry TEXT
);

CREATE TABLE trips (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  enquiry_id TEXT REFERENCES enquiries(id) ON DELETE SET NULL,
  advisor_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  destination TEXT NOT NULL,
  status TEXT NOT NULL,
  disruption TEXT,
  depart_date TEXT NOT NULL,
  return_date TEXT NOT NULL,
  adults INTEGER NOT NULL,
  children INTEGER NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX trips_user ON trips(user_id, depart_date);

CREATE TABLE travellers (
  id TEXT PRIMARY KEY,
  trip_id TEXT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  given_names TEXT NOT NULL,
  surname TEXT NOT NULL,
  passport_number_enc TEXT,
  passport_last4 TEXT,
  passport_expiry TEXT,
  nationality TEXT
);

CREATE TABLE segments (
  id TEXT PRIMARY KEY,
  trip_id TEXT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  flight TEXT NOT NULL,
  from_code TEXT NOT NULL, from_city TEXT NOT NULL, from_tz TEXT NOT NULL,
  to_code TEXT NOT NULL, to_city TEXT NOT NULL, to_tz TEXT NOT NULL,
  depart_utc TEXT NOT NULL,
  arrive_utc TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'On time'
);

CREATE TABLE quotes (
  id TEXT PRIMARY KEY,
  trip_id TEXT NOT NULL UNIQUE REFERENCES trips(id) ON DELETE CASCADE,
  deposit_percent INTEGER NOT NULL,
  held_until TEXT NOT NULL,
  intro TEXT NOT NULL DEFAULT '',
  approved_by TEXT NOT NULL,
  approved_at TEXT NOT NULL
);

CREATE TABLE quote_options (
  id TEXT PRIMARY KEY,
  quote_id TEXT NOT NULL REFERENCES quotes(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  label TEXT NOT NULL,
  airline TEXT NOT NULL,
  per_adult_cents INTEGER NOT NULL,
  per_child_cents INTEGER NOT NULL,
  terms TEXT NOT NULL,
  source TEXT NOT NULL
);

CREATE TABLE payments (
  id TEXT PRIMARY KEY,
  trip_id TEXT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  option_id TEXT NOT NULL REFERENCES quote_options(id),
  amount_cents INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('succeeded','declined')),
  provider TEXT NOT NULL,
  provider_ref TEXT NOT NULL,
  idempotency_key TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL
);
CREATE INDEX payments_trip ON payments(trip_id);

CREATE TABLE reminders (
  id TEXT PRIMARY KEY,
  trip_id TEXT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  due TEXT NOT NULL,
  done INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE documents (
  id TEXT PRIMARY KEY,
  trip_id TEXT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  ready INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE drafts (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  trip_id TEXT REFERENCES trips(id) ON DELETE CASCADE,
  client_name TEXT NOT NULL,
  reason TEXT NOT NULL,
  body TEXT NOT NULL,
  original_body TEXT NOT NULL,
  sources TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  decided_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  decided_at TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX drafts_status ON drafts(status, created_at);

CREATE TABLE alerts (
  id TEXT PRIMARY KEY,
  trip_id TEXT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  flight TEXT NOT NULL,
  change TEXT NOT NULL,
  severity TEXT NOT NULL CHECK (severity IN ('high','medium','low')),
  detected_at TEXT NOT NULL,
  draft_id TEXT REFERENCES drafts(id) ON DELETE SET NULL,
  resolved INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE messages (
  id INTEGER PRIMARY KEY,
  trip_id TEXT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE audit_log (
  id INTEGER PRIMARY KEY,
  at TEXT NOT NULL,
  actor_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  actor_label TEXT NOT NULL,
  action TEXT NOT NULL,
  entity TEXT,
  entity_id TEXT
);
CREATE INDEX audit_at ON audit_log(at);

CREATE TABLE outbox (
  id INTEGER PRIMARY KEY,
  to_email TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','sent','failed')),
  created_at TEXT NOT NULL,
  sent_at TEXT
);

CREATE TABLE faq_categories (id TEXT PRIMARY KEY, name TEXT NOT NULL, icon TEXT NOT NULL, position INTEGER NOT NULL);

CREATE TABLE faqs (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL REFERENCES faq_categories(id),
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  keywords TEXT NOT NULL DEFAULT '[]',
  links TEXT NOT NULL DEFAULT '[]',
  reviewed_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  reviewed_at TEXT,
  updated_at TEXT NOT NULL
);

CREATE TABLE ai_usage (day TEXT PRIMARY KEY, requests INTEGER NOT NULL DEFAULT 0, input_tokens INTEGER NOT NULL DEFAULT 0, output_tokens INTEGER NOT NULL DEFAULT 0);
`,
  },
  {
    id: 2,
    name: "reminder emails",
    sql: `
-- When the reminder email went out, so each reminder is emailed once.
ALTER TABLE reminders ADD COLUMN emailed_at TEXT;
CREATE INDEX reminders_pending ON reminders (done, emailed_at, due);
`,
  },
  {
    id: 3,
    name: "site content and planner question bank",
    sql: `
-- Reference content that used to live in code. Loaded from data/catalog.json on first start.
CREATE TABLE airports (
  code TEXT PRIMARY KEY CHECK (length(code) = 3),
  city TEXT NOT NULL,
  country TEXT NOT NULL,
  hours_from_akl REAL NOT NULL CHECK (hours_from_akl >= 0),
  region TEXT NOT NULL,
  lat REAL NOT NULL,
  lon REAL NOT NULL
);

-- Overseas places with our own notes (search results and the trip assistant).
CREATE TABLE destinations (
  name TEXT PRIMARY KEY,
  country TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('City', 'Country', 'Region', 'Place')),
  region TEXT NOT NULL,
  airport TEXT NOT NULL REFERENCES airports(code),
  blurb TEXT NOT NULL,
  photo TEXT NOT NULL,
  best_time TEXT NOT NULL,
  position INTEGER NOT NULL
);

-- Places in Aotearoa on the home page. Photo credits are required by their licences.
CREATE TABLE nz_places (
  name TEXT PRIMARY KEY,
  region TEXT NOT NULL,
  island TEXT NOT NULL CHECK (island IN ('North Island', 'South Island')),
  blurb TEXT NOT NULL,
  image TEXT NOT NULL,
  image_alt TEXT,
  credit_author TEXT NOT NULL,
  credit_license TEXT NOT NULL,
  credit_file TEXT NOT NULL,
  airport TEXT NOT NULL REFERENCES airports(code),
  tags TEXT NOT NULL DEFAULT '[]',
  position INTEGER NOT NULL
);

-- The "Popular overseas destinations" cards.
CREATE TABLE featured_destinations (
  key TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  blurb TEXT NOT NULL,
  place TEXT NOT NULL,
  photo TEXT NOT NULL,
  search TEXT NOT NULL,
  position INTEGER NOT NULL
);

-- The "Popular domestic routes" list.
CREATE TABLE featured_routes (
  from_code TEXT NOT NULL REFERENCES airports(code),
  to_code TEXT NOT NULL REFERENCES airports(code),
  position INTEGER NOT NULL,
  PRIMARY KEY (from_code, to_code)
);

-- The trip planner's question bank: questions with answers an advisor has written or checked.
-- Featured questions are the "Try one of these" buttons; inactive ones are kept but not used.
CREATE TABLE plan_questions (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  question TEXT NOT NULL,
  keywords TEXT NOT NULL DEFAULT '[]',
  reply_text TEXT NOT NULL,
  days TEXT NOT NULL DEFAULT '[]',
  estimate TEXT NOT NULL DEFAULT '',
  sources TEXT NOT NULL DEFAULT '[]',
  featured INTEGER NOT NULL DEFAULT 0 CHECK (featured IN (0, 1)),
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  position INTEGER NOT NULL,
  reviewed_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  reviewed_at TEXT,
  updated_at TEXT NOT NULL
);
CREATE INDEX plan_questions_order ON plan_questions (active, featured, position);
`,
  },
  {
    id: 4,
    name: "coordinates for places in Aotearoa",
    // Lets the home page link each place straight to its search page, so a click doesn't wait
    // for the outside place-search service (issue I-01). Existing rows get their coordinates here;
    // a new database gets them from data/catalog.json.
    sql: `
ALTER TABLE nz_places ADD COLUMN kind TEXT NOT NULL DEFAULT 'Place';
ALTER TABLE nz_places ADD COLUMN lat REAL CHECK (lat BETWEEN -90 AND 90);
ALTER TABLE nz_places ADD COLUMN lon REAL CHECK (lon BETWEEN -180 AND 180);
UPDATE nz_places SET kind = 'Town', lat = -45.0312, lon = 168.6626 WHERE name = 'Queenstown';
UPDATE nz_places SET kind = 'City', lat = -38.1368, lon = 176.2497 WHERE name = 'Rotorua';
UPDATE nz_places SET kind = 'Region', lat = -35.2167, lon = 174.1667 WHERE name = 'Bay of Islands';
UPDATE nz_places SET kind = 'Nature', lat = -44.6414, lon = 167.8974 WHERE name = 'Milford Sound';
UPDATE nz_places SET kind = 'Nature', lat = -43.5950, lon = 170.1418 WHERE name = 'Aoraki / Mount Cook';
UPDATE nz_places SET kind = 'Nature', lat = -40.9333, lon = 172.9667 WHERE name = 'Abel Tasman National Park';
UPDATE nz_places SET kind = 'Town', lat = -42.4008, lon = 173.6814 WHERE name = 'Kaikōura';
UPDATE nz_places SET kind = 'Nature', lat = -43.4667, lon = 170.1833 WHERE name = 'Franz Josef Glacier';
`,
  },
];
