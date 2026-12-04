# GCash registration update — 4 December 2026

GCash is now the default registration payment choice. After saving a new entry,
the form immediately shows the existing authorised GCash QR, exact server-priced
entry fee, Save QR and Open GCash app links. The app link opens GCash home; it is
not an approved WebPay checkout or an automatic debit. The player uploads/scans
the supplied QR, checks the masked recipient and enters the shown PHP amount.

The GCash flow has no receipt-reference field. The player explicitly taps
“I’ve paid with GCash” after success in the app. This saves an immutable
payment_claimed_at timestamp and queues the normal Sheet mirror, while trusted
payment_status stays pending. “Payment reported — awaiting verification” appears
in the same existing Sheet status column. A customer claim, app launch or return
to the website never marks an entry paid. Automatic verification still requires
approved GCash WebPay access; the earlier merchant enquiry is not approval.

Existing unpaid/unreported bank entries have an explicit Use GCash instead
button with a warning not to switch after already paying. Only a private entry
capability can request the switch. It retains the server amount, archives the
old method/receiving snapshot and queues the updated Sheet row. Confirmed or
reported payments cannot switch. Retries/concurrent reports do not replace the
first report or create duplicate entries. Other payment methods retain their
reference and remittance sender requirements. Existing shop checkout is unchanged.

Applied additive migration0016: nullable payment_claimed_at/payment_history_json
on event_registrations only. No existing entries or bank instructions were
changed by rollout; two pending Rang-Ay entries and one shop order were preserved.
There is no Sheet reset or new header schema. Local Workers/D1 and browser tests
cover reference-free reports, pending-versus-paid distinction, safe switching,
old bank snapshot preservation, concurrency, same-tab Sheet/CSV updates, exact
fees/QR links, private resume, officer confirmation and 320/390/768/1440 layouts.

# December 12, 2026 registration

Homepage inline form and `/register/` collect full name, age on event day, DOB,
barangay, city, province, tournament history (0,1,2,3,4,5+) and Chess.com rating
(or Unrated). Players explicitly choose Adult (PHP350) or Kids (PHP300), as
confirmed by the owner. No age cutoff has been supplied; no eligibility rule is
invented. Officers can configure the confirmed maximum kids' age later.

Entries save durably in D1 and mirror automatically to **Dec 12 Registrations**
in the existing spreadsheet `1HyWudE1b-yizLdvrjAwUfx7roC-jLYQZig-VfpoCLbI`.
General memberships, historical tournament entries, orders and payments are
preserved. Migrations 0014 and 0015 are additive; never rerun the old Sheet reset.
The new tab uses stable entry IDs, exact headers, RAW values and verified writes.
Retries stay queued. Do not sort/move/edit mirror rows; use officer verification
in `/admin/#dec12-roster` and Google filter views.

Payment amounts are recorded server-side at registration; receiving details lock
when instructions are requested. Existing Rang-Ay, GCash, PayPal and remittance
methods are reused. A receipt reference never marks an entry paid. Only an
authenticated officer can confirm receipt. No card provider was enabled.
The registration's private capability is a random token, hashed in D1, carried
only in a URL fragment/sessionStorage. Player rosters and CSV exports require
an officer session. CSV guards against spreadsheet formula injection. Print
copies only the event roster into an A4 landscape view for December 11.

Email delivery is prepared but **disabled**: owner answered the recipient question
by requesting a new Sheet tab, without supplying the additional email addresses.
Cloudflare sending domain `notify.chessunitedglobal.com` is ready with SPF/DKIM/
DMARC on that subdomain only; existing main-domain mail DNS was not changed.
Cloudflare sent a verification email to the previously supplied
`tokyoricky@gmail.com`. That destination was unverified at setup. Free verified-
destination quota is 200 emails/day. Do not claim notification delivery or send
player details until the officer confirms verified recipients and enables it.
The private five-minute scheduler owns the native `REGISTRATION_EMAIL` binding;
Pages queues optional notifications in D1. No mail API secrets are in the browser.

Local tests use fake accounts and temporary databases only; no production test
registration/order/payment/email has been created. `test:event-registration`
checks validation, retries, identity protection, exact fees, immutable payment
snapshots, references, officer-only confirmation/export, Sheet conflicts/retries,
and notification queue behavior. `qa:event-registration` exercises real Workers,
D1 and Chromium including homepage/mobile form, private resume, payment, officer
verification, one-page printed roster and persistent background audio.
