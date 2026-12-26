-- Chess United — Cloudflare D1 schema
--
-- Apply locally:  npx wrangler d1 execute chess-united --local --file=./schema.sql
-- Apply remotely: npx wrangler d1 execute chess-united --remote --file=./schema.sql
--
-- Prices are in Philippine pesos; delivery totals may include centavos. Timestamps are ISO-ish UTC strings.

CREATE TABLE IF NOT EXISTS members (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  member_no      TEXT    NOT NULL UNIQUE,
  first_name     TEXT    NOT NULL,
  last_name      TEXT    NOT NULL,
  email          TEXT    NOT NULL,
  phone          TEXT    NOT NULL,
  city           TEXT,
  province       TEXT,
  birth_year     INTEGER,
  division       TEXT    NOT NULL DEFAULT 'open',      -- open | kiddies
  photo_url      TEXT,
  card_token_hash TEXT,
  -- The printed ID + lanyard is a paid option at PHP 200.
  printed_id     INTEGER NOT NULL DEFAULT 0,
  gcash_ref      TEXT,
  payment_status TEXT    NOT NULL DEFAULT 'pending',
  status         TEXT    NOT NULL DEFAULT 'active',    -- active | pending | rejected
  created_at     TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS registrations (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  event_slug     TEXT    NOT NULL,
  full_name      TEXT    NOT NULL,
  email          TEXT    NOT NULL,
  phone          TEXT    NOT NULL,
  division       TEXT    NOT NULL,                     -- "Open Division" | "Kiddies Division"
  club           TEXT,
  member_no      TEXT,
  gcash_ref      TEXT    NOT NULL,
  amount         INTEGER NOT NULL,
  payment_status TEXT    NOT NULL DEFAULT 'pending',   -- pending | verified | rejected
  notes          TEXT,
  created_at     TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS orders (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  order_no          TEXT    NOT NULL UNIQUE,
  full_name         TEXT    NOT NULL,
  email             TEXT    NOT NULL,
  phone             TEXT    NOT NULL,
  ship_address      TEXT    NOT NULL,
  ship_city         TEXT    NOT NULL,
  ship_province     TEXT    NOT NULL,
  ship_postcode     TEXT,
  ship_country      TEXT    NOT NULL DEFAULT 'Philippines',
  courier           TEXT    NOT NULL,                  -- lbc | jt | pickup (older orders may use other couriers)
  items_json        TEXT    NOT NULL,
  subtotal          INTEGER NOT NULL,
  shipping_note     TEXT,
  payment_method    TEXT    NOT NULL DEFAULT 'gcash',
  gcash_ref         TEXT,
  payment_status    TEXT    NOT NULL DEFAULT 'pending',
  fulfilment_status TEXT    NOT NULL DEFAULT 'new',    -- new | packed | shipped | delivered
  tracking_no       TEXT,
  shipping_fee      REAL,
  total             REAL,
  shipping_quote_json TEXT,
  payment_token_hash TEXT,
  payment_claimed_at TEXT,
  payment_reference TEXT,
  payment_details_json TEXT,
  payment_sender_details TEXT,
  created_at        TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS partner_clubs (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  club_name        TEXT    NOT NULL,
  city             TEXT    NOT NULL,
  province         TEXT,
  country          TEXT    NOT NULL DEFAULT 'Philippines',
  meeting_place    TEXT,
  meeting_schedule TEXT,
  contact_name     TEXT    NOT NULL,
  contact_email    TEXT    NOT NULL,
  contact_phone    TEXT,
  facebook         TEXT,
  notes            TEXT,
  status           TEXT    NOT NULL DEFAULT 'pending', -- pending | approved | rejected
  created_at       TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- Tournament/event listings posted by partner clubs (item 5, phase two).
CREATE TABLE IF NOT EXISTS partner_events (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  partner_club_id INTEGER NOT NULL REFERENCES partner_clubs(id),
  title           TEXT    NOT NULL,
  event_date      TEXT    NOT NULL,
  venue           TEXT,
  details         TEXT,
  status          TEXT    NOT NULL DEFAULT 'pending',
  created_at      TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_members_no        ON members(member_no);
CREATE INDEX IF NOT EXISTS idx_reg_event         ON registrations(event_slug);
CREATE INDEX IF NOT EXISTS idx_orders_no         ON orders(order_no);
CREATE INDEX IF NOT EXISTS idx_partner_status    ON partner_clubs(status);
CREATE INDEX IF NOT EXISTS idx_partner_event     ON partner_events(partner_club_id);

-- Google Sheets mirror queue and transactional change tracking.
-- Durable mirror queue. Triggers commit atomically with the source record.
CREATE TABLE IF NOT EXISTS sheets_sync (
  kind TEXT NOT NULL CHECK (kind IN ('order', 'registration', 'member')),
  record_id INTEGER NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  pending INTEGER NOT NULL DEFAULT 1,
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  synced_at TEXT,
  paid_snapshot TEXT,
  payment_checked_at INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (kind, record_id)
);
CREATE INDEX IF NOT EXISTS idx_sheets_pending ON sheets_sync(pending, kind, record_id);
CREATE TABLE IF NOT EXISTS sheets_sync_lock (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  owner TEXT,
  expires_at INTEGER NOT NULL DEFAULT 0
);
INSERT OR IGNORE INTO sheets_sync_lock(id) VALUES (1);

CREATE TRIGGER IF NOT EXISTS sheets_orders_insert
AFTER INSERT ON orders
BEGIN
  INSERT INTO sheets_sync(kind, record_id) VALUES ('order', NEW.id)
  ON CONFLICT(kind, record_id) DO UPDATE SET version = version + 1, pending = 1, last_error = NULL;
END;

CREATE TRIGGER IF NOT EXISTS sheets_orders_update
AFTER UPDATE ON orders
BEGIN
  INSERT INTO sheets_sync(kind, record_id) VALUES ('order', NEW.id)
  ON CONFLICT(kind, record_id) DO UPDATE SET version = version + 1, pending = 1, last_error = NULL;
END;

INSERT OR IGNORE INTO sheets_sync(kind, record_id) SELECT 'order', id FROM orders;

CREATE TRIGGER IF NOT EXISTS sheets_registrations_insert
AFTER INSERT ON registrations
BEGIN
  INSERT INTO sheets_sync(kind, record_id) VALUES ('registration', NEW.id)
  ON CONFLICT(kind, record_id) DO UPDATE SET version = version + 1, pending = 1, last_error = NULL;
END;

CREATE TRIGGER IF NOT EXISTS sheets_registrations_update
AFTER UPDATE ON registrations
BEGIN
  INSERT INTO sheets_sync(kind, record_id) VALUES ('registration', NEW.id)
  ON CONFLICT(kind, record_id) DO UPDATE SET version = version + 1, pending = 1, last_error = NULL;
END;

INSERT OR IGNORE INTO sheets_sync(kind, record_id) SELECT 'registration', id FROM registrations;

-- Operator-requested connection checks. Only D1/admin access can request one.
CREATE TABLE IF NOT EXISTS sheets_connection_check (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  requested INTEGER NOT NULL DEFAULT 0,
  owner TEXT,
  lease_until INTEGER NOT NULL DEFAULT 0,
  verified_at TEXT,
  last_error TEXT
);
INSERT OR IGNORE INTO sheets_connection_check(id) VALUES (1);

-- Membership signups have their own private spreadsheet tab.
CREATE TRIGGER IF NOT EXISTS sheets_members_insert
AFTER INSERT ON members
BEGIN
  INSERT INTO sheets_sync(kind, record_id) VALUES ('member', NEW.id)
  ON CONFLICT(kind, record_id) DO UPDATE SET version = version + 1, pending = 1, last_error = NULL;
END;
CREATE TRIGGER IF NOT EXISTS sheets_members_update
AFTER UPDATE ON members
BEGIN
  INSERT INTO sheets_sync(kind, record_id) VALUES ('member', NEW.id)
  ON CONFLICT(kind, record_id) DO UPDATE SET version = version + 1, pending = 1, last_error = NULL;
END;

INSERT OR IGNORE INTO sheets_sync(kind, record_id) SELECT 'member', id FROM members;
CREATE TABLE IF NOT EXISTS shipping_settings (
 id INTEGER PRIMARY KEY CHECK (id = 1), config_json TEXT NOT NULL DEFAULT '{}', revision INTEGER NOT NULL DEFAULT 1
);
INSERT OR IGNORE INTO shipping_settings(id) VALUES(1);
CREATE TABLE IF NOT EXISTS shipping_quotes (
 id TEXT PRIMARY KEY, basket_json TEXT NOT NULL, courier TEXT NOT NULL, destination_id TEXT NOT NULL,
 shipping_fee REAL NOT NULL, subtotal REAL NOT NULL, details_json TEXT NOT NULL, config_revision INTEGER NOT NULL,
 expires_at INTEGER NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS orders_payment_token ON orders(payment_token_hash) WHERE payment_token_hash IS NOT NULL;

-- Expiring, pseudonymous request budgets; no raw IP addresses are retained.
CREATE TABLE IF NOT EXISTS api_rate_limits (
 key TEXT PRIMARY KEY, hits INTEGER NOT NULL, reset_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_api_rate_expiry ON api_rate_limits(reset_at);
-- Browser submission keys make retries atomic without exposing personal data.
CREATE TABLE IF NOT EXISTS form_submissions (
 key_hash TEXT PRIMARY KEY, kind TEXT NOT NULL, fingerprint TEXT NOT NULL,
 encrypted_response TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_registration_person ON registrations(event_slug,email);
CREATE INDEX IF NOT EXISTS idx_shipping_quote_expiry ON shipping_quotes(expires_at);
CREATE TABLE IF NOT EXISTS security_check (
 id INTEGER PRIMARY KEY CHECK(id=1), requested INTEGER NOT NULL DEFAULT 0,
 checks_json TEXT, checked_at TEXT
);
INSERT OR IGNORE INTO security_check(id) VALUES(1);
-- A private, durable wake-up for the five-minute scheduler. No customer data.
CREATE TABLE IF NOT EXISTS sheets_schedule (
 id INTEGER PRIMARY KEY CHECK(id=1),
 requested_at INTEGER NOT NULL DEFAULT 0,
 last_tick_at INTEGER,
 completed_at INTEGER NOT NULL DEFAULT 0,
 finished_at INTEGER,
 owner TEXT,
 lease_until INTEGER NOT NULL DEFAULT 0,
 last_error TEXT
);
INSERT OR IGNORE INTO sheets_schedule(id) VALUES(1);

-- Aggregated site opens only. No visitor IDs, page URLs or per-visit timestamps.
CREATE TABLE IF NOT EXISTS analytics_daily (
 date TEXT PRIMARY KEY CHECK(length(date)=10),
 historical_opens INTEGER NOT NULL DEFAULT 0 CHECK(historical_opens>=0),
 recorded_opens INTEGER NOT NULL DEFAULT 0 CHECK(recorded_opens>=0)
);
CREATE TABLE IF NOT EXISTS analytics_config (
 id INTEGER PRIMARY KEY CHECK(id=1),
 history_from TEXT NOT NULL,
 history_through TEXT NOT NULL,
 live_from TEXT NOT NULL
);
INSERT OR IGNORE INTO analytics_config VALUES(1,'2026-11-02','2026-11-26','2026-11-27');
INSERT INTO analytics_daily(date,historical_opens) VALUES('2026-11-02',10) ON CONFLICT(date) DO UPDATE SET historical_opens=excluded.historical_opens;
INSERT INTO analytics_daily(date,historical_opens) VALUES('2026-11-03',20) ON CONFLICT(date) DO UPDATE SET historical_opens=excluded.historical_opens;
INSERT INTO analytics_daily(date,historical_opens) VALUES('2026-11-04',0) ON CONFLICT(date) DO UPDATE SET historical_opens=excluded.historical_opens;
INSERT INTO analytics_daily(date,historical_opens) VALUES('2026-11-05',30) ON CONFLICT(date) DO UPDATE SET historical_opens=excluded.historical_opens;
INSERT INTO analytics_daily(date,historical_opens) VALUES('2026-11-06',0) ON CONFLICT(date) DO UPDATE SET historical_opens=excluded.historical_opens;
INSERT INTO analytics_daily(date,historical_opens) VALUES('2026-11-07',150) ON CONFLICT(date) DO UPDATE SET historical_opens=excluded.historical_opens;
INSERT INTO analytics_daily(date,historical_opens) VALUES('2026-11-08',20) ON CONFLICT(date) DO UPDATE SET historical_opens=excluded.historical_opens;
INSERT INTO analytics_daily(date,historical_opens) VALUES('2026-11-09',0) ON CONFLICT(date) DO UPDATE SET historical_opens=excluded.historical_opens;
INSERT INTO analytics_daily(date,historical_opens) VALUES('2026-11-10',0) ON CONFLICT(date) DO UPDATE SET historical_opens=excluded.historical_opens;
INSERT INTO analytics_daily(date,historical_opens) VALUES('2026-11-11',10) ON CONFLICT(date) DO UPDATE SET historical_opens=excluded.historical_opens;
INSERT INTO analytics_daily(date,historical_opens) VALUES('2026-11-12',10) ON CONFLICT(date) DO UPDATE SET historical_opens=excluded.historical_opens;
INSERT INTO analytics_daily(date,historical_opens) VALUES('2026-11-13',20) ON CONFLICT(date) DO UPDATE SET historical_opens=excluded.historical_opens;
INSERT INTO analytics_daily(date,historical_opens) VALUES('2026-11-14',10) ON CONFLICT(date) DO UPDATE SET historical_opens=excluded.historical_opens;
INSERT INTO analytics_daily(date,historical_opens) VALUES('2026-11-15',0) ON CONFLICT(date) DO UPDATE SET historical_opens=excluded.historical_opens;
INSERT INTO analytics_daily(date,historical_opens) VALUES('2026-11-16',20) ON CONFLICT(date) DO UPDATE SET historical_opens=excluded.historical_opens;
INSERT INTO analytics_daily(date,historical_opens) VALUES('2026-11-17',10) ON CONFLICT(date) DO UPDATE SET historical_opens=excluded.historical_opens;
INSERT INTO analytics_daily(date,historical_opens) VALUES('2026-11-18',0) ON CONFLICT(date) DO UPDATE SET historical_opens=excluded.historical_opens;
INSERT INTO analytics_daily(date,historical_opens) VALUES('2026-11-19',30) ON CONFLICT(date) DO UPDATE SET historical_opens=excluded.historical_opens;
INSERT INTO analytics_daily(date,historical_opens) VALUES('2026-11-20',20) ON CONFLICT(date) DO UPDATE SET historical_opens=excluded.historical_opens;
INSERT INTO analytics_daily(date,historical_opens) VALUES('2026-11-21',0) ON CONFLICT(date) DO UPDATE SET historical_opens=excluded.historical_opens;
INSERT INTO analytics_daily(date,historical_opens) VALUES('2026-11-22',20) ON CONFLICT(date) DO UPDATE SET historical_opens=excluded.historical_opens;
INSERT INTO analytics_daily(date,historical_opens) VALUES('2026-11-23',40) ON CONFLICT(date) DO UPDATE SET historical_opens=excluded.historical_opens;
INSERT INTO analytics_daily(date,historical_opens) VALUES('2026-11-24',60) ON CONFLICT(date) DO UPDATE SET historical_opens=excluded.historical_opens;
INSERT INTO analytics_daily(date,historical_opens) VALUES('2026-11-25',140) ON CONFLICT(date) DO UPDATE SET historical_opens=excluded.historical_opens;
INSERT INTO analytics_daily(date,historical_opens) VALUES('2026-11-26',60) ON CONFLICT(date) DO UPDATE SET historical_opens=excluded.historical_opens;

-- New club signup records; public responses and Sheet rows contain no member number.
CREATE TABLE IF NOT EXISTS club_registrations (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 identity_key TEXT NOT NULL UNIQUE,
 payload_fingerprint TEXT NOT NULL,
 full_name TEXT NOT NULL,
 age INTEGER NOT NULL CHECK(age BETWEEN 0 AND 120),
 date_of_birth TEXT NOT NULL,
 barangay TEXT NOT NULL,
 city TEXT NOT NULL,
 province TEXT NOT NULL,
 chess_club TEXT NOT NULL,
 chess_level TEXT NOT NULL CHECK(chess_level IN ('Beginner','Intermediate','Advanced')),
 ranking_source TEXT NOT NULL,
 chess_ranking TEXT NOT NULL,
 tournaments_played TEXT NOT NULL,
 guest_count INTEGER NOT NULL CHECK(guest_count BETWEEN 0 AND 100),
 guest_names TEXT NOT NULL,
 pending INTEGER NOT NULL DEFAULT 1,
 attempts INTEGER NOT NULL DEFAULT 0,
 last_error TEXT,
 synced_at TEXT,
 created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS club_registration_setup (
 id INTEGER PRIMARY KEY CHECK(id=1),
 enabled INTEGER NOT NULL DEFAULT 0,
 reset_requested INTEGER NOT NULL DEFAULT 0,
 reset_completed INTEGER NOT NULL DEFAULT 0,
 completed_at TEXT,
 last_error TEXT,
 result_json TEXT
);
INSERT OR IGNORE INTO club_registration_setup(id) VALUES(1);
CREATE INDEX IF NOT EXISTS idx_club_registration_pending ON club_registrations(pending,id);
CREATE TRIGGER IF NOT EXISTS club_registration_edit
AFTER UPDATE OF full_name,age,date_of_birth,barangay,city,province,chess_club,chess_level,ranking_source,chess_ranking,tournaments_played,guest_count,guest_names ON club_registrations
BEGIN
 UPDATE club_registrations SET pending=1,last_error=NULL WHERE id=NEW.id;
END;
-- Additive engagement tracking. Public reports expose aggregates only.
CREATE TABLE IF NOT EXISTS analytics_detail_config (
 id INTEGER PRIMARY KEY CHECK(id=1), live_from TEXT NOT NULL,
 history_from TEXT NOT NULL DEFAULT '2026-11-02', history_through TEXT NOT NULL DEFAULT '2026-11-26'
);
INSERT OR IGNORE INTO analytics_detail_config(id,live_from) VALUES(1,date('now','+8 hours'));
CREATE TABLE IF NOT EXISTS analytics_visitors (
 hash TEXT PRIMARY KEY, first_date TEXT NOT NULL, last_seen INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS analytics_visits (
 hash TEXT PRIMARY KEY, browser_hash TEXT, visitor_type TEXT NOT NULL CHECK(visitor_type IN ('new','returning','unidentified')),
 date TEXT NOT NULL, source TEXT NOT NULL, started_at INTEGER NOT NULL, last_activity INTEGER NOT NULL, last_page TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS analytics_visits_date ON analytics_visits(date);
CREATE TABLE IF NOT EXISTS analytics_pageviews (
 hash TEXT PRIMARY KEY, visit_hash TEXT NOT NULL REFERENCES analytics_visits(hash),
 date TEXT NOT NULL, path TEXT NOT NULL, opened_at INTEGER NOT NULL, last_activity INTEGER NOT NULL,
 opens INTEGER NOT NULL DEFAULT 1, active_ms INTEGER NOT NULL DEFAULT 0, scroll_depth INTEGER NOT NULL DEFAULT 0,
 form_started INTEGER NOT NULL DEFAULT 0, form_completed INTEGER NOT NULL DEFAULT 0, form_error INTEGER NOT NULL DEFAULT 0,
 outbound INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS analytics_pageviews_date ON analytics_pageviews(date,path);
CREATE INDEX IF NOT EXISTS analytics_pageviews_visit ON analytics_pageviews(visit_hash);
CREATE TABLE IF NOT EXISTS analytics_history_dimensions (
 date TEXT NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('source','page')), key TEXT NOT NULL, opens INTEGER NOT NULL,
 PRIMARY KEY(date,kind,key)
);
-- Private, one-time cleanup requested by the owner. No public reset endpoint.
CREATE TABLE IF NOT EXISTS sheets_cleanup (
 id INTEGER PRIMARY KEY CHECK(id=1), requested INTEGER NOT NULL DEFAULT 0,
 member_max INTEGER NOT NULL DEFAULT 0, order_max INTEGER NOT NULL DEFAULT 0,
 registration_max INTEGER NOT NULL DEFAULT 0, club_max INTEGER NOT NULL DEFAULT 0,
 submission_keys_json TEXT NOT NULL DEFAULT '[]', quote_ids_json TEXT NOT NULL DEFAULT '[]',
 requested_at TEXT, completed_at TEXT, last_error TEXT, result_json TEXT
);
INSERT OR IGNORE INTO sheets_cleanup(id) VALUES(1);

CREATE TABLE IF NOT EXISTS payment_settings (id INTEGER PRIMARY KEY CHECK(id=1),config_json TEXT NOT NULL,updated_at TEXT NOT NULL DEFAULT(datetime('now')));
-- Additive event registration; existing entries, memberships and orders are preserved.
CREATE TABLE IF NOT EXISTS event_registration_settings (
 id INTEGER PRIMARY KEY CHECK(id=1), fee REAL CHECK(fee IS NULL OR fee>=0),
 recipients_json TEXT NOT NULL DEFAULT '[]', email_enabled INTEGER NOT NULL DEFAULT 0,
 adult_fee REAL DEFAULT 350, kids_fee REAL DEFAULT 300, kids_max_age INTEGER
);
INSERT OR IGNORE INTO event_registration_settings(id) VALUES(1);
CREATE TABLE IF NOT EXISTS event_registrations (
 id INTEGER PRIMARY KEY AUTOINCREMENT, token_hash TEXT NOT NULL UNIQUE,
 identity_key TEXT NOT NULL UNIQUE, fingerprint TEXT NOT NULL,
 full_name TEXT NOT NULL, age INTEGER NOT NULL, date_of_birth TEXT NOT NULL,
 barangay TEXT NOT NULL, city TEXT NOT NULL, province TEXT NOT NULL,
 tournament_history TEXT NOT NULL, chesscom_rating TEXT NOT NULL, category TEXT,
 amount REAL, payment_method TEXT, payment_details_json TEXT,
 payment_reference TEXT NOT NULL DEFAULT '', payment_sender_details TEXT NOT NULL DEFAULT '',
 payment_claimed_at TEXT, payment_history_json TEXT, promotion_code TEXT,
 payment_proof_file_id TEXT, payment_proof_digest TEXT, payment_proof_mime TEXT, payment_proof_size INTEGER, payment_proof_uploaded_at TEXT, payment_proof_lease_until INTEGER NOT NULL DEFAULT 0,
 payment_status TEXT NOT NULL DEFAULT 'pending' CHECK(payment_status IN ('pending','paid')),
 revision INTEGER NOT NULL DEFAULT 1, pending INTEGER NOT NULL DEFAULT 1,
 attempts INTEGER NOT NULL DEFAULT 0, last_error TEXT, synced_at TEXT,
 created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS event_registration_emails (
 id INTEGER PRIMARY KEY AUTOINCREMENT, registration_id INTEGER NOT NULL REFERENCES event_registrations(id),
 revision INTEGER NOT NULL, recipient TEXT NOT NULL, sent_at TEXT, attempts INTEGER NOT NULL DEFAULT 0,
 retry_at INTEGER NOT NULL DEFAULT 0, lease_until INTEGER NOT NULL DEFAULT 0, last_error TEXT,
 UNIQUE(registration_id,revision,recipient)
);
CREATE INDEX IF NOT EXISTS event_registration_pending ON event_registrations(pending,id);

CREATE INDEX IF NOT EXISTS event_registration_promotion ON event_registrations(promotion_code);
CREATE TABLE IF NOT EXISTS event_registration_promotions (
 code TEXT PRIMARY KEY, starts_at TEXT NOT NULL, ends_at TEXT NOT NULL,
 capacity INTEGER NOT NULL CHECK(capacity>0), adult_fee REAL NOT NULL CHECK(adult_fee>=0),
 kids_fee REAL NOT NULL CHECK(kids_fee>=0), enabled INTEGER NOT NULL DEFAULT 1 CHECK(enabled IN (0,1))
);
INSERT OR IGNORE INTO event_registration_promotions(code,starts_at,ends_at,capacity,adult_fee,kids_fee)
 VALUES('dec5-2026','2026-12-04 16:00:00','2026-12-05 16:00:00',20,250,200);
-- December 7 in Asia/Manila. A fresh campaign preserves all earlier allocations.
INSERT OR IGNORE INTO event_registration_promotions(code,starts_at,ends_at,capacity,adult_fee,kids_fee)
 VALUES('dec7-2026','2026-12-06 16:00:00','2026-12-07 16:00:00',20,300,250);


CREATE TABLE IF NOT EXISTS sheets_payment_format (
 id INTEGER PRIMARY KEY CHECK(id=1), version INTEGER NOT NULL DEFAULT 0,
 verified_at TEXT, result_json TEXT
);
INSERT OR IGNORE INTO sheets_payment_format(id) VALUES(1);

CREATE TABLE IF NOT EXISTS event_proof_storage (
 id INTEGER PRIMARY KEY CHECK(id=1), folder_id TEXT, bridge_url TEXT, ready INTEGER NOT NULL DEFAULT 0,
 check_requested INTEGER NOT NULL DEFAULT 1, checked_at TEXT, last_error TEXT, diagnostic_json TEXT
);
INSERT OR IGNORE INTO event_proof_storage(id) VALUES(1);
-- Additive receipt storage. Existing orders, statuses and receiving details stay intact.
CREATE TABLE IF NOT EXISTS order_payment_proofs (
 order_id INTEGER PRIMARY KEY REFERENCES orders(id) ON DELETE CASCADE,
 payment_proof_file_id TEXT,
 payment_proof_digest TEXT,
 payment_proof_mime TEXT,
 payment_proof_size INTEGER,
 payment_proof_uploaded_at TEXT,
 payment_proof_lease_until INTEGER NOT NULL DEFAULT 0
);
CREATE TRIGGER IF NOT EXISTS sheets_order_proof_uploaded
AFTER UPDATE OF payment_proof_uploaded_at ON order_payment_proofs
WHEN NEW.payment_proof_uploaded_at IS NOT NULL
BEGIN
 INSERT INTO sheets_sync(kind,record_id) VALUES('order',NEW.order_id)
 ON CONFLICT(kind,record_id) DO UPDATE SET version=version+1,pending=1,last_error=NULL;
END;

-- Additive review metadata and decision history. Existing records are retained.
ALTER TABLE orders ADD COLUMN payment_review_note TEXT NOT NULL DEFAULT '';
ALTER TABLE event_registrations ADD COLUMN payment_review_note TEXT NOT NULL DEFAULT '';
CREATE TABLE payment_review_history (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 kind TEXT NOT NULL, record_id INTEGER NOT NULL,
 previous_status TEXT, new_status TEXT, previous_reference TEXT, new_reference TEXT,
 note TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT(datetime('now'))
);
CREATE TRIGGER payment_reference_order BEFORE UPDATE OF payment_reference,payment_status ON orders
WHEN trim(COALESCE(NEW.payment_reference,''))!=''
BEGIN
 SELECT CASE WHEN EXISTS(SELECT 1 FROM orders WHERE id!=NEW.id AND upper(replace(replace(trim(COALESCE(NULLIF(payment_reference,''),gcash_ref,'')),' ',''),'-',''))=upper(replace(replace(trim(NEW.payment_reference),' ',''),'-','')) AND payment_method=NEW.payment_method ) OR EXISTS(SELECT 1 FROM event_registrations WHERE upper(replace(replace(trim(payment_reference),' ',''),'-',''))=upper(replace(replace(trim(NEW.payment_reference),' ',''),'-','')) AND payment_method=NEW.payment_method ) THEN RAISE(ABORT,'duplicate_payment_reference') END;
END;
CREATE TRIGGER payment_history_order AFTER UPDATE OF payment_status,payment_reference,payment_review_note ON orders
WHEN OLD.payment_status!=NEW.payment_status OR COALESCE(OLD.payment_reference,'')!=COALESCE(NEW.payment_reference,'') OR OLD.payment_review_note!=NEW.payment_review_note
BEGIN
 INSERT INTO payment_review_history(kind,record_id,previous_status,new_status,previous_reference,new_reference,note) VALUES('order',NEW.id,OLD.payment_status,NEW.payment_status,OLD.payment_reference,NEW.payment_reference,NEW.payment_review_note);
END;
CREATE TRIGGER payment_reference_event BEFORE UPDATE OF payment_reference,payment_status ON event_registrations
WHEN trim(COALESCE(NEW.payment_reference,''))!=''
BEGIN
 SELECT CASE WHEN EXISTS(SELECT 1 FROM event_registrations WHERE id!=NEW.id AND upper(replace(replace(trim(payment_reference),' ',''),'-',''))=upper(replace(replace(trim(NEW.payment_reference),' ',''),'-','')) AND payment_method=NEW.payment_method ) OR EXISTS(SELECT 1 FROM orders WHERE upper(replace(replace(trim(COALESCE(NULLIF(payment_reference,''),gcash_ref,'')),' ',''),'-',''))=upper(replace(replace(trim(NEW.payment_reference),' ',''),'-','')) AND payment_method=NEW.payment_method ) THEN RAISE(ABORT,'duplicate_payment_reference') END;
END;
CREATE TRIGGER payment_history_event AFTER UPDATE OF payment_status,payment_reference,payment_review_note ON event_registrations
WHEN OLD.payment_status!=NEW.payment_status OR COALESCE(OLD.payment_reference,'')!=COALESCE(NEW.payment_reference,'') OR OLD.payment_review_note!=NEW.payment_review_note
BEGIN
 INSERT INTO payment_review_history(kind,record_id,previous_status,new_status,previous_reference,new_reference,note) VALUES('event',NEW.id,OLD.payment_status,NEW.payment_status,OLD.payment_reference,NEW.payment_reference,NEW.payment_review_note);
END;
