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
