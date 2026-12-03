-- Confirmed by the club: adult PHP350; kids PHP300. Age cutoff not yet supplied.
ALTER TABLE event_registration_settings ADD COLUMN adult_fee REAL DEFAULT 350;
ALTER TABLE event_registration_settings ADD COLUMN kids_fee REAL DEFAULT 300;
ALTER TABLE event_registration_settings ADD COLUMN kids_max_age INTEGER;
ALTER TABLE event_registrations ADD COLUMN category TEXT;
