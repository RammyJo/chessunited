-- One-day promotion. UTC bounds correspond to December 5 in Asia/Manila.
ALTER TABLE event_registrations ADD COLUMN promotion_code TEXT;
CREATE INDEX IF NOT EXISTS event_registration_promotion ON event_registrations(promotion_code);
CREATE TABLE IF NOT EXISTS event_registration_promotions (
 code TEXT PRIMARY KEY, starts_at TEXT NOT NULL, ends_at TEXT NOT NULL,
 capacity INTEGER NOT NULL CHECK(capacity>0), adult_fee REAL NOT NULL CHECK(adult_fee>=0),
 kids_fee REAL NOT NULL CHECK(kids_fee>=0), enabled INTEGER NOT NULL DEFAULT 1 CHECK(enabled IN (0,1))
);
INSERT OR IGNORE INTO event_registration_promotions(code,starts_at,ends_at,capacity,adult_fee,kids_fee)
 VALUES('dec5-2026','2026-12-04 16:00:00','2026-12-05 16:00:00',20,250,200);
