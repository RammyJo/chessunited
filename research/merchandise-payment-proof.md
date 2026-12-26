# Merchandise payment flow aligned with registration

## Result

- Existing products, cart, shipping quotes, server-locked totals, GCash receiver/QR, bank/provider receiving snapshots and six-tab navigation are retained.
- Before receiving instructions, the merchandise payment screen explains that the buyer must capture the successful payment receipt and upload it before confirming.
- A styled **Upload picture** button opens the native image picker. The native file input stays hidden, accepts JPG/PNG/WebP and enforces the same 5 MB limit as registration. File bytes are validated again by the server.
- GCash no longer asks the buyer to type a receipt number. Existing bank, PayPal and remittance reference/sender requirements remain supported.
- The confirm button stays disabled until a real upload is saved. A forged client `proofUploaded`/`screenshotSent` value cannot bypass the backend check. Uploading or submitting never marks money received; officers still verify receipt.
- The existing owner-authorized restricted Drive connection/folder is reused. No new Google account, payment provider, uploaded receipt email or public image link is introduced.
- Screenshot links appear in the private Orders sheet's appended `payment_screenshot` column (AA), in the admin order row and in the officer verification dialog. Public/private customer receipt responses expose only the uploaded flag, not the Drive file ID/link.
- The private order link resumes the saved upload without another order or payment. Previous paid/reported orders remain usable without retroactively requiring another screenshot. Upload retries reuse a reserved job/file and a record lease to avoid duplicate files.
- Fixed existing admin queue rows accumulating on refresh; receipt links and statuses now replace the previous render. Checkout scrolling also respects reduced-motion preferences.

## Storage and rollout

`migrations/0023_order_payment_proof.sql` creates an independent `order_payment_proofs` child table and a Sheets queue trigger. It is additive and idempotent; it does not change existing order rows, amounts or payment statuses. It was applied to the existing `chess-united` production D1 database before publishing the new Pages build.

Registration and merchandise now share the checked Drive upload transport. Existing registration upload behavior, owner bridge signatures, folder restrictions and screenshot validation are retained.

Sheets gains a correct A1 column-name helper for AA and beyond. Header upgrade accepts the old 26-column Orders schema, appends the screenshot field and refuses to overwrite occupied unknown cells. Existing status/paid columns do not move. The current scheduled queue picks up the link automatically; the scheduler Worker itself needs no change.

The owner completed CLI authorization for the existing Pages and D1 resources. Migration 0023 was applied successfully, and the receipt table plus queue trigger were verified before deployment. Existing order counts, amount totals, claimed counts and paid counts match the pre-migration snapshot.

## Validation performed

- Astro check/build/static QA pass. No new public content page or tab is added.
- Actual local Workers/D1 proof tests pass: required stored screenshot, MIME/size/origin/token checks, same-file recovery after a lost reply, concurrent retry leases, one Drive file, no automatic paid state, no public file IDs, legacy paid rows unchanged, private admin link and AA Sheets cell, occupied-column conflict protection.
- Existing registration proof runtime passes with both service-account Drive and owner bridge fixtures. Its temporary pre-event clock keeps the historical test independent of today's date; production clocks are unchanged.
- Sheets: 18 unit tests and the Workers/D1 runtime pass. Payment-option runtime, nine local security groups and the existing order/shipping amount checks pass.
- Actual Chromium + local Workers/D1 checkout passes all six configured methods: Rang-Ay, PayPal, Western Union, Palawan, Cebuana and GCash. Tests use the Upload picture file chooser, enforce disabled confirmation until saved, recover after reload without a second upload, retain reference/sender rules, confirm pending status, and require a real officer action before counting received sales. Mobile/desktop, persistent audio and production CSP are covered.
- Drive, receiving accounts, payments, Google Sheets and emails are local test fixtures. No production customer entry, order, receipt image, payment or email was generated during validation.

## Production publication and verification

- Published code `b0ecd3d` to project `chessunited`, production branch `main`; canonical deployment `7c52d517-b852-4bbd-b0f2-3044e5e9330f` completed successfully on 26 December 2026. Public page: https://chessunitedglobal.com/shop/.
- Verified the live shop reminder, hidden image input, Upload picture button, initially disabled confirm action and deployed upload client. Payment options and existing tournament-registration GET endpoints return HTTP 200; existing proof storage reports ready. The historical December 12 event remains closed.
- Production retains its DB binding, four environment variable names, compatibility date `2026-10-01` and empty compatibility flags. Existing private Drive connection is reused.
- Requested the standard private Sheets connection check through the operator-controlled D1 record and existing background endpoint. It completed at `2026-12-26 16:55:59` with `verified_at` populated, `requested=0` and `last_error=NULL`. This check validates owned headers and safely prepares the appended Orders screenshot column. No Orders sync jobs remain pending.
- Rechecked order aggregate snapshots after publication: counts, amounts and payment states are unchanged. No production test order, payment, receipt row, Drive image or email was created. Real authenticated uploads were exercised against the actual local Workers/D1 stack and fixture Drive transport; production Drive readiness and Sheets header/write access were checked without uploading a fabricated customer receipt.
