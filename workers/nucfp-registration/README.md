# NUCFP registration deployment

The canonical site update is in `src/components/NetworkPartner.astro`. On January 1, 2027, the live Pages production deployment contained changes not yet in the remote repository, so replacing its full build would have risked losing assets or Functions. This narrowly scoped Worker appends the membership form to the existing NUCFP affiliation section without replacing the Pages deployment.

- Worker name: `chessunited-nucfp-registration`
- Routes: `chessunitedglobal.com/` and `chessunitedglobal.com/partners/*`
- Both routes are configured fail-open to preserve the existing website in case of Worker request quota exhaustion.
- Existing production Pages deployment, APIs, database and DNS remain unchanged.
- The Worker skips injection if the source already contains `.nucfp-registration`.

When the full current site source is reconciled, deploy the canonical Astro component normally. Verify that the homepage and Partners page contain exactly one membership CTA, then remove these two Worker routes (after verifying the Pages origin has the CTA). Do not overwrite the live site with an older build.

