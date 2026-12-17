# Quant job ads in eight consecutive weeks

Run `python3 scripts/longevity/rebuild.py` from a full clone with Python 3.10 or newer. It reads the Git history of `public/data/jobs.json` through [December 14, 2026](https://github.com/kadoa-org/quant-jobs/commit/c50d1b749dce69719dfa21dcae06b73cd864f6df) and rewrites both CSVs in `public/charts/`. It uses the last revision on each of 153 archive dates.

## Sample

The frozen input, [cohort.csv](cohort.csv), contains the 1,063 ads reviewed after initial coverage checks. The firm and posting key identify the ad in the archive. The script reconstructs the date first seen and the weekly observations. It does not redo the editorial review.

- We started with trading, quant research, development, data science, machine learning, software engineering and trading systems ads first seen from July through September 2026. We left out internships, talent pools and general applications.
- We screened out severe coverage drops, apparent 50-listing caps and feeds that went unchanged for four weeks. The archive cannot distinguish an unchanged board from a missed refresh.
- The focused sample includes roles at hedge funds and proprietary trading firms where the `title` or `duties` tied the work to trading, investment research or supporting systems. The broader comparison also includes ads classified as `asset manager` or `other role`.

## Weekly checks

We compared each firm’s set of posting keys with the previous available set. A key is a requisition ID where possible and otherwise a URL. Only a change in the set qualifies as a check. Week one spans days 7–13 after first sighting and week eight spans days 56–62.

We needed a check in every week, including weeks after an ad disappeared. That left 440 of the 477 focused ads and 1,003 of the 1,063 broader ads. For each ad, a week counts if at least one qualifying snapshot contains its key. An ad that misses a week drops out of all later columns, even if it returns. The denominator stays fixed.

The original analysis counted repeated snapshots and found 339 of 477 ads in all eight weeks. The revised analysis finds 306 of 440. The change rule favors firms with frequent posting activity. A change elsewhere on the board cannot prove that an individual application was open. These counts measure archived appearances and tell us nothing about hires.
