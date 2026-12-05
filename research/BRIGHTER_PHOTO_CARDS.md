# Brighter homepage and event cards — 5 December 2026

Applied Sean's supplied visual feedback to the Saturday chess hero and the shared event cards on the homepage and Events page.

- Edited the existing hero photograph with the image tool: cropped out the dark ceiling, lifted shadows and midtones, and retained the players, boards and setting. Optimized the result into responsive WebP sizes and a JPEG fallback. Original images remain available.
- Made the hero frame square and removed its additional dark bottom overlay.
- Replaced flat event-card backgrounds with decorative club-gallery photos, fading into a bright cream area for readable dates, titles, venues and links. These images show the club setting; they do not claim to document future external tournaments. Preserved all event details, destinations, date filtering and archive identifiers.
- Kept the established borders, blue/red palette, mobile layout and reduced-motion support. Registration, payments, customer records and Google Sheets were not changed.

Validation: Astro check (48 files, zero diagnostics), full 25-page build, static/build QA (zero errors/warnings; 1,969 links and 254 images), and git diff check passed. Chromium checks confirmed loaded images and no horizontal overflow on the homepage at 320, 390, 768 and 1440 pixels and Events at 320, 768 and 1440 pixels. Mobile and desktop screenshots were inspected. Browser checks intercepted API writes and made no production registrations or payment reports.
