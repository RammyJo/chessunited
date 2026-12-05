CREATE TABLE IF NOT EXISTS sheets_payment_format (
 id INTEGER PRIMARY KEY CHECK(id=1), version INTEGER NOT NULL DEFAULT 0,
 verified_at TEXT, result_json TEXT
);
INSERT OR IGNORE INTO sheets_payment_format(id) VALUES(1);
