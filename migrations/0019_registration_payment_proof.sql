ALTER TABLE event_registrations ADD COLUMN payment_proof_file_id TEXT;
ALTER TABLE event_registrations ADD COLUMN payment_proof_digest TEXT;
ALTER TABLE event_registrations ADD COLUMN payment_proof_mime TEXT;
ALTER TABLE event_registrations ADD COLUMN payment_proof_size INTEGER;
ALTER TABLE event_registrations ADD COLUMN payment_proof_uploaded_at TEXT;
ALTER TABLE event_registrations ADD COLUMN payment_proof_lease_until INTEGER NOT NULL DEFAULT 0;
CREATE TABLE IF NOT EXISTS event_proof_storage (
 id INTEGER PRIMARY KEY CHECK(id=1), folder_id TEXT, ready INTEGER NOT NULL DEFAULT 0,
 check_requested INTEGER NOT NULL DEFAULT 1, checked_at TEXT, last_error TEXT, diagnostic_json TEXT
);
INSERT OR IGNORE INTO event_proof_storage(id) VALUES(1);
