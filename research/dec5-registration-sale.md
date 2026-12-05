# Tournament 3.0 December 5 sale

Applied the supplied offer to new December 12 tournament registrations: Open (stored category Adult) PHP250, Kids PHP200; one shared capacity of 20 new registrations, December 5, 2026 only in Asia/Manila. The exclusive UTC deadline is December 5 16:00:00 (midnight December 6 locally). Standard prices remain PHP350/PHP300.

Existing saved registrations retain their fee and payment details; there is no retroactive repricing. One slot is allocated when a new registration is saved, regardless of payment status. Private-token retries and duplicate player identities do not consume another slot. No payment confirmation or provider behavior is changed.

Migration 0017 adds a promotion marker/index and campaign configuration without replacing records. The cap check, category price and promotion marker are calculated in one serialized SQLite INSERT; request-supplied fees are ignored. Fees persist on the registration and flow through existing payment instructions, Google Sheet, CSV and print roster.

The homepage, registration page and Tournament 3.0 event page use a native HTML sale banner matching the site motif. The original poster image was visible in chat but not available as local file bytes, and is not represented as an uploaded original. Banner and form refresh availability and remove the sale at the deadline without reload. Regular fees return automatically when full or expired. The final saved fee is shown before payment.

Validation: Astro check, build, static/build QA, 23-page CSP check, actual Workers/D1 runtime registration regression including 24 mixed-category concurrent submissions for the last 19 slots, retry/forged amount checks, scheduled/active/full/exclusive expiry and fee persistence. Actual local browser regression covers homepage banner/form, discounted GCash amount, Sheet/CSV amount, private resume, officer verification, print, continuous audio, 320/390/768/1440 layouts and an open-tab deadline transition. Local fixtures only; no production test registrations, payments or emails.
