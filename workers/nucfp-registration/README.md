# NUCFP registration deployment

Canonical source: `src/components/NetworkPartner.astro`, `src/data/navigation.mjs` and the original supplied `public/images/partners/nucfp-membership-poster.jpg`.

The existing Pages deployment has newer content not yet in the remote repository. This Worker augments existing HTML responses on public site pages with Join NUCFP navigation, the official individual form and supplied NUCFP promotional artwork, preserving the signed certificate. The original JPEG is a binary module (`poster.jpg`) and served at `/images/partners/nucfp-membership-poster.jpg`.

Routes are narrowly scoped to known public page groups, the homepage and the poster path. All routes fail open. API, administrative, membership card and order endpoints are unaffected. Existing Pages deployment, D1 and DNS are unchanged. Native source content is detected to prevent duplicate navigation/registration/poster.

When the full current site source is reconciled, deploy the canonical Astro update normally. Confirm the actual Pages origin shows the navigation, certificate, form and poster before removing the overlay routes.
