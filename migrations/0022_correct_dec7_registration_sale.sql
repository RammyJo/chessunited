-- Correct the Dec 7 promotion for new registrations only.
-- Saved registration amounts, allocations and payment states are untouched.
UPDATE event_registration_promotions
SET adult_fee = 300, kids_fee = 250
WHERE code = 'dec7-2026' AND adult_fee = 250 AND kids_fee = 200;
