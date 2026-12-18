# December 14 website priorities

Implements the requested December 14, 2026 campaign using confirmed information from the club.

- Manila leads the homepage through January 2, 2027, inclusive (Asia/Manila civil dates).
- January 2027 is second during that window and leads January 3–31. School and Coaching follow. After January 31 the School leads.
- School launch: December 14 at VIS A VIS CAFE, a Christian-owned café near the plaza. Lesson formats, schedules and fees are still awaiting Coach Henry.
- January calendar includes the supplied January 2 return date and the existing weekly Saturday pattern. Saturday sessions are explicitly tentative; no new tournaments or lessons were invented.
- December gallery and both permanent event archives are linked from the homepage. Official Tournament 3.0 results, photos and separate opening/closing recordings are awaiting supplied material.
- Supplied YouTube video kyE0JhK5bgQ is labelled Manna Mall Awards Ceremony based on the user's accompanying text. RsYYZgZqIE0 appears on CUBE UNITED and Videos. Existing hosted videos are retained. These links are embedded, not downloaded.
- Background music ducks while an embedded YouTube player is playing/buffering. The existing audio element survives internal navigation.

## Missing material

The request referred to two December photos but did not attach them. It also omitted official 3.0 placings and the opening/closing ceremony URLs. Detailed January tournaments and School/Coaching lesson schedules were not supplied. Archive sections describe those omissions rather than inventing material.

YouTube metadata requests returned a proxy 403 in this environment. Browser tests verify the supplied IDs, player integration and music lifecycle using a provider fixture; they do not establish independent YouTube playback or video identity.

## Validation

Astro check: 66 files, no errors/warnings/hints. Production build: 35 pages. Static QA: 3,414 links and 307 images, no errors/warnings. CSP checks: 33 routes. Three targeted automated tests cover inclusive date transitions, the complete January date grid and the calendar export. Chromium checks cover 320–1440 px layouts, date transitions, new routes, supplied video placement and continuous/ducked music. No payment submissions, customer records or external emails were generated.

No backend or database changes were made. The expired December 7 sale was not renewed; its static fallback prices were aligned to the existing corrected Open ₱300 / Kids ₱250 data.

## Publication

Source release: `39ba95f5f03cbe3563873fc3a8fc185351c1d913`, pushed to main. The Cloudflare connector requires reauthentication. The existing manual deployment workflow was dispatched against that commit (GitHub Actions run `49937538554`). Install, shipping regression tests and the full production build passed. Deployment stopped before publishing because both `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` GitHub Actions secrets are absent. No deployment was made by this task. Reconnect the existing Cloudflare connector to complete publication; alternatively, the repository owner can configure the existing workflow's deployment credentials securely.

## Successful production publication

After the owner authorized the existing Wrangler CLI using its device flow, the release was rebuilt and deployed to the existing `chessunited` Pages project on production branch `main`. Cloudflare confirmed canonical deployment `4823fc28-0a7e-441e-b744-5221fd183f5a` (commit metadata `3b5f8b4`) with status `success` at `https://4823fc28.chessunited.pages.dev` and the existing `https://chessunitedglobal.com` domain.

Production GET checks returned HTTP 200 for the homepage, Manila, January calendar, CUBE UNITED, Videos, December gallery, Manna event archive, both new scripts and the calendar download. The supplied video IDs are present in the intended pages. Payment options and tournament-registration GET endpoints returned HTTP 200; payment proof upload remains ready, and registration for the past December 12 event is closed. The D1 identifier, all four production environment variable/secret names, compatibility date and empty compatibility flags were verified unchanged. No registration, payment or email submissions were made during verification.

The plugin connection remains missing Pages scope and the GitHub Actions secrets remain absent; neither blocks the successfully authorized CLI release. The missing content listed above is still outstanding.
