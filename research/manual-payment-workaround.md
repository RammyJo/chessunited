# Manual payment reporting and staff verification

Chess United uses the existing checkout, private order links, Cloudflare Pages/D1, restricted Drive uploads and Sheets mirror. Phase 1 requires the provider transaction reference and accepts an optional screenshot. A customer report stays pending until staff match the incoming funds to the exact amount in the receiving account. Order references and provider transaction references remain separate.

## Delivered behavior

- Merchandise checkout offers receiving details, copy/app helpers, a required reference and optional JPG/PNG/WebP screenshot. Upload downtime does not prevent reporting a reference. The site does not collect bank passwords, card numbers or OTPs.
- The Orders dashboard supports customer/reference search and payment filters, confirmation, a correction request with a customer-visible note, and recording an already completed refund. Requesting a correction reopens the existing payment report through its private link, preserving totals and payment history. Customers are reminded not to send money again.
- Provider references are normalized for spaces/hyphens/case and checked in D1 triggers across merchandise and December tournament registrations. Concurrent duplicate allocation fails atomically. Existing legacy order GCash references are included. A rejected reference remains visible in audit history. References currently assigned to refunded orders cannot be reused.
- The December tournament flow also requires references, makes screenshots optional and exposes staff correction/history. The past December 12 event remains closed. New tournament configuration is separate from this payment change.
- D1 triggers record reference changes, review notes, status changes and dates. History is private and begins with this release. The existing shared officer login does not identify individual team members.
- Orders payment decisions come from the dashboard. Sheets displays the resulting status and private screenshot links. A manual edit to Orders' Paid column is restored from D1 during synchronization. Legacy membership and old tournament Paid controls retain their earlier behavior. Event-roster staff decisions remain in the dashboard.
- Sheets status colors include green for confirmed, yellow for review, red for attention and gray for awaiting payment/refunded. Revenue totals count verified payments.
- Producers Bank was enabled using the previously supplied account number 130251006763 and account name Ricky Shetty. Rang-Ay, GCash, PayPal and remittance configurations are retained.

## Migration and rollout

Migration 0024 adds review notes, a history table and triggers without updating historical orders or registrations. It was applied once to the existing production database before publication. Order and registration counts, total amounts and paid counts matched the pre-migration snapshot. No fake production order, registration, upload, audit record, charge or email was created.

## Validation

- Astro check reports zero errors, warnings and hints. Build and static QA pass.
- Actual local Workers/D1 tests cover required references, reports without screenshots, repeat submissions, duplicate references across order/event tables, staff authentication, correction and resubmission, approval, recorded refunds and audit history.
- The existing optional screenshot runtime passes image/private-token/origin/size checks, retry recovery, concurrency, restricted Drive transport, Sheets AA links and legacy paid-order preservation.
- Actual local Chromium/Workers/D1 checkout passes all six previously configured methods with fake receiving accounts. It covers mobile/desktop, optional screenshot upload, GCash reporting without an image, private status links, reload recovery, required sender details, staff confirmation, verified sales, persistent navigation audio and CSP. No payment provider is opened. Producers uses the same bank-transfer rendering as Rang-Ay.

## Remaining provider work

Automatic gateway checkout and card acceptance require an approved merchant account, credentials and provider verification. Those are not available in this session. The GCash replacement QR image also has not been supplied as accessible image bytes, so GCash continues to use the confirmed number and Express Send. MariBank/QRPh compatibility is not advertised or assumed.

## Production release

Published code 21dd266 to the existing chessunited production branch. Canonical deployment dd25161e-f10d-4a70-8c54-e825a69bf797 completed successfully. Live shop, admin page, payment-options and tournament-settings reads returned HTTP 200. The public directory exposes seven configured methods including Producers Bank. The December 12 event remains closed.

The operator-requested Sheets connection check completed at 2026-12-26 23:50:12 UTC with no error. Payment formatting version 3 was verified at the same time and the Orders queue has zero pending entries. No real customer payment or provider call was made to validate the release.
