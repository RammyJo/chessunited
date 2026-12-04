-- Customer reports are separate from trusted payment confirmation.
ALTER TABLE event_registrations ADD COLUMN payment_claimed_at TEXT;
-- Preserve earlier receiving instructions when an unpaid entry switches to GCash.
ALTER TABLE event_registrations ADD COLUMN payment_history_json TEXT;
