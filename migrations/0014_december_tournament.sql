-- Additive event registration; existing entries, memberships and orders are preserved.
CREATE TABLE IF NOT EXISTS event_registration_settings (
 id INTEGER PRIMARY KEY CHECK(id=1), fee REAL CHECK(fee IS NULL OR fee>=0),
 recipients_json TEXT NOT NULL DEFAULT '[]', email_enabled INTEGER NOT NULL DEFAULT 0
);
INSERT OR IGNORE INTO event_registration_settings(id) VALUES(1);
CREATE TABLE IF NOT EXISTS event_registrations (
 id INTEGER PRIMARY KEY AUTOINCREMENT, token_hash TEXT NOT NULL UNIQUE,
 identity_key TEXT NOT NULL UNIQUE, fingerprint TEXT NOT NULL,
 full_name TEXT NOT NULL, age INTEGER NOT NULL, date_of_birth TEXT NOT NULL,
 barangay TEXT NOT NULL, city TEXT NOT NULL, province TEXT NOT NULL,
 tournament_history TEXT NOT NULL, chesscom_rating TEXT NOT NULL,
 amount REAL, payment_method TEXT, payment_details_json TEXT,
 payment_reference TEXT NOT NULL DEFAULT '', payment_sender_details TEXT NOT NULL DEFAULT '',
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
