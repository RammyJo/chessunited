# Sales page and payment options — 3 December 2026

The supplied sales-page guidance was reviewed as reference material. We keep the existing Astro/Cloudflare Pages + D1 + Google Sheets stack, catalogue, prices, private saved-order links and officer verification. No Supabase migration, new site subscription, invented USD rate, fake reviews, stock claims or automated email confirmations were added.

The club supplied its receiving details and explicitly requested Rang-Ay as the preferred local bank. `research/payment-options.initial.json` is the public receiving configuration approved in chat. Producers Bank and credit cards were subsequently deferred ("skip it for now"); they do not appear as customer payment options. Producers is disabled in the officer settings, ready only if details are supplied later. There is no direct card gateway or card collection form.

The shop now has a product introduction, category shortcuts, transparent totals, order-help FAQs and payment directory. Home and footer link to payment options, with Rang-Ay and #SupportLocal prominent. Live receiving details are read from D1 rather than copied into multiple HTML bank numbers. The public contact supplied by the club is used for enquiries; source contains no private login credentials.

Available methods after configuration: Rang-Ay first, existing GCash, PayPal by email, Western Union, Palawan Express and Cebuana. PayPal opens its own site; the buyer enters the supplied email and exact PHP amount and selects goods/services. This is a manual PayPal payment workflow, not an automatically captured PayPal Orders/card integration. PayPal.Me profiles can optionally be configured for a verified business, but no profile link was invented for the supplied email.

Bank/remittance/PayPal claims remain pending until officers verify actual receipt. Each draft locks its receiving details, currency and server-priced total; later setting changes only affect new orders. Buyer flags, receipt codes and screenshots never mark an order paid. Western Union MTCNs require ten digits; remittances also record the sender's name and sending country. Private order tokens, officer authentication, rate limiting and existing GCash validation remain. References/sender details are mirrored to the Orders sheet by appending Y and Z; existing A–X data and the paid column are preserved. The officer confirmation dialog shows the selected provider and actual reference.

Online totals remain PHP, with domestic delivery/pickup. Buyers abroad must confirm supported currency, exchange rate, provider fees and receiver payout before sending. International payment does not promise international shipping. We do not advertise universal access to all currencies, countries or cards.

Migration 0013 is additive: three nullable order columns and an optional settings table. Do not rerun the ALTER statements against a migrated database. Existing customer/order/registration/payment/analytics data must be preserved. Initial receiving settings are inserted only if a settings row does not already exist. No resets or cleanup flags are involved.

Provider references checked:
- PayPal receiving by email: https://securepayments.paypal.com/ph/cshelp/article/how-do-i-receive-money-through-paypal-help667
- PayPal sending and goods/services: https://securepayments.paypal.com/ph/cshelp/article/how-do-i-send-money-help293
- PayPal.Me amount/currency links: https://securepayments.paypal.com/ph/cshelp/article/what-is-paypalme-help432
- Western Union receiving and recipient requirements: https://www.westernunion.com/ph/en/receive-money.html

Validation: Astro check/build/static QA; local Workers/D1 payment-options runtime; Sheets regression (including safe 24-column header extension); security runtime; actual browser checkout for all six methods and officer confirmation/sales; CSP; automatic entrance/persistent music regression. Test accounts and receipt codes stay local; no provider is opened or charged.
