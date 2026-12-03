-- Add payment choices without rewriting existing orders or payment marks.
ALTER TABLE orders ADD COLUMN payment_reference TEXT;
ALTER TABLE orders ADD COLUMN payment_details_json TEXT;
ALTER TABLE orders ADD COLUMN payment_sender_details TEXT;
CREATE TABLE IF NOT EXISTS payment_settings (
 id INTEGER PRIMARY KEY CHECK(id=1),
 config_json TEXT NOT NULL,
 updated_at TEXT NOT NULL DEFAULT(datetime('now'))
);
