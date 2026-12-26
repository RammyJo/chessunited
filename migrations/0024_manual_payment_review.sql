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
