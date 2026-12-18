# December Drive photo import

The owner supplied two Google Drive folders and authorized using their contents on the website:

- `1Jn6nAwUgYpAOgiNjZw8Gq-iZCykMAvCY`: DECEMBER PHOTO GALLERY, 11 JPEG files.
- `1gjOEyPGjwOyzAAemCxNuH3XTcs8hDzTF`: HEAD SHOTS, 5 JPEG files.

All 16 files were downloaded successfully. Two exact duplicate uploads were removed: the repeated book-meetup photo inside the December folder and the portrait shared across both folders. All 14 unique photos are retained. Source filenames, Drive identifiers and original SHA-256 digests are recorded in `src/data/december-2026-photos.json`.

The images were oriented using EXIF, resized without upscaling, stripped of metadata and exported as responsive WebP derivatives (480/960/1600 px where available). The complete published image set is about 3.25 MB. Raw 6,000-pixel studio originals are kept outside the repository, not deployed.

## Placement and attribution limits

- December gallery: all 14 photos, nine community/book images followed by five portrait images. Full images open in the existing accessible photo viewer.
- Team: five portrait photos in an unlabelled club portrait collection. The files do not map portraits to the named team roster, so no identities were assigned from faces.
- Existing Book page: four supplied photos showing Chess Mastery in the community.
- Homepage and main Gallery: three fresh photo previews linking to the December gallery, without displacing the Manila/January/School/Coaching priorities.
- Both December event archives link to the general December community collection. No supplied image is asserted to be from Manna Mall or Tournament 3.0 without event evidence.

Neither folder contains a video, official tournament results, or a detailed January programme. Existing video embeds remain unchanged. Portrait-to-name mapping and event-specific provenance remain unconfirmed.

## Validation

Astro check passed for 67 files with no errors, warnings or hints. Build and static QA passed (3,569 links, 339 images). A targeted Chromium run checked 20 layouts across 320/390/768/1440 px, gallery counts of 14/5/4, loading the full images, next-photo keyboard navigation and closing the viewer. No JavaScript errors occurred. External providers and all writes were blocked during local browser checks. No registration/payment records or emails were generated.

## Published release

Release commit `abb7dd0` was published through the owner-authorized Wrangler CLI. Cloudflare's canonical production deployment is `74ec57c4-1baf-44f6-836d-afa21d70c2c5`, status `success`, on the existing `chessunitedglobal.com` domain. Live GET checks confirmed the December gallery (14 photos), Team (5 portraits), Book (4 photos), homepage/gallery/archive links and all 14 full-size WebP files. The payment-proof readiness endpoint remained healthy; the existing D1 binding and all four production environment variable/secret names were verified unchanged.
