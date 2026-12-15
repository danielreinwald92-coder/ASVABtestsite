# Mission ASVAB — Current Project State

Baseline verified November 29, 2026. Practice updates checked locally December 14, 2026.

This is the compact handoff index for a new development session. Read `AGENTS.md` or
`CLAUDE.md` first for binding rules, then use this file to locate current implementation
state and remaining priorities. Historical files under `docs/superpowers/` explain how
features were built; unchecked boxes there are not the current work queue.

## Practice updates (December 14, 2026)

- The homepage uses the current tab’s quiz state and this browser’s latest result, mission and job goal. Signed-in users with a future test date see a countdown. Shared browsers show local progress to anyone using the same profile.
- `js/home-practice.js` selects AR, WK, MK, PC and a rotating technical subject by local calendar date. Questions and explanations load when opened. `missionasvab.daily.v1` holds today’s answer indices and completion dates with scores. Challenge streaks and the rolling average of up to seven sets are separate from test results and account history.
- `my-options.html` saves one branch, code and title in `missionasvab.goal.v1`. The matcher reads the latest local result. Diagnostic, single-section and tutor results cannot supply job comparisons. No job requirements were refreshed.
- The four preset cards use `getTestDetails` for durations and counts. Arrow keys move between presets. The picker, introduction, quiz and results share the `.practice-map` header style. Today’s Mission appears before the detailed section breakdown.
- The picker and introduction read section metadata directly. They no longer execute or prefetch the bank or scoring libraries. The service worker still caches the offline shell in the background.

## Analytics setup

- `js/analytics.js` queues GA4 events through the existing data layer. Compare `practice_start`, `practice_section_start`, `practice_section_complete`, `practice_complete` and `practice_results_view` by test type, mode and section where applicable. Section events apply to timed tests. Differences suggest drop-off, including people who resume later. Results views include reloads.
- Additional events are `daily_start` on first answer, `daily_complete`, `lesson_complete` on first local completion, and `sign_up` on signup response with a session or identities. Custom parameters are limited to `test_type`, `practice_mode` and `practice_section`. Confirm reporting after deployment.

- Google Tag Manager container `GTM-KV4C7MHR` is loaded by `js/analytics.js` on all pages except admin. The shared chrome generator preserves the head tag on generated pages.
- The published container response includes GA4 Measurement ID `G-194WWZH8T0`. Installing the container loads its published tags; verify an actual collection request after deployment.
- CSP allows the GTM loader and GA4 collection endpoints; inline scripts remain prohibited. Verify GA4 Realtime after deployment and container publication.

## Publisher content and contact

- `support@missionasvab.org` forwards through Cloudflare Email Routing to the owner's verified Gmail. The routing rule was Active and its MX records publicly resolved on November 29, 2026. Forwarding is inbound only; outgoing support-address replies are not configured. No end-to-end delivery test has been performed.
- The About page explains the independent publisher, automated content checks, scoring limits, source editions and corrections, without a personal name. Footer Contact links go to `about.html#contact`.
- All 99 featured job pages now include role-specific preparation notes, illustrative score-path walkthroughs and career questions from `scripts/job-guidance.js`. Eligibility data is unchanged and source freshness is not implied by this content update.
- The study-guide landing view includes a static eight-subject lesson directory and worked study examples. Privacy text reflects active analytics, local flashcards and ads not yet enabled. Configure consent and update the policy before activating ads.

## Production Baseline

- Static HTML/JavaScript application deployed from GitHub `main` to Cloudflare Workers static assets (`mission-asvab`). Workers Builds publishes `dist/` using `wrangler.jsonc`; GitHub CI validates on Ubuntu 24.04 (pinned for Playwright compatibility). The canonical production
  URL is `https://www.missionasvab.org`; the bare domain permanently redirects to `www`.
- Thirty-seven root pages (incl. the Dec 2026 `afqt-predictor-test.html` APT explainer) plus 99 generated job pages in `jobs/`; account and admin data use Supabase project `rcspwkmrtukblvvdifer`.
- SEO foundation pass (Sep 2026): complete OG/twitter/favicon metadata and JSON-LD on all public
  pages, an OG share image, and five indexable resource pages (FAQ, scores guide, math formula
  sheet, word list, week-by-week study plan) cross-linked from footers and a homepage band.
- UI modernization (Sep 2026, "energetic hybrid"): navy/gold kept; Cormorant Garamond replaced
  sitewide by Barlow Condensed (uppercase display) + Chakra Petch (scores/timers/section codes);
  css/shared.css grew a component layer (btn/card/patch/radius/elevation tokens); all emoji
  (static and JS-injected) replaced with stroke SVGs / section-code patch badges (Sep 6).
- Product polish (Sep 6, 2026): vocab flashcard deck extended 30 -> 131 cards (append-only, SR
  state keyed by word so existing progress survives), llms.txt added for AI-assistant visibility,
  quiz payload preloaded on quiz.html. Only the engine is now prefetched from select-test/test-intro.
- Indexing: app pages (quiz, results, dashboard, auth, admin, test-intro) send
  `X-Robots-Tag: noindex, follow` from `vercel.json` and are deliberately NOT disallowed in
  robots.txt (a Disallow would hide the header). The SEO contract test derives the sitemap's
  expected page set from that header rule.
- Guest practice works without an account. Every completed test produces a deterministic Today’s
  Mission that opens a real study chapter and checkpoint. Supabase adds saved test/mission history,
  profiles, reports, cross-device mission status, and guarded admin operations.
- Site chrome (Sep 26, 2026 polish pass): one generated nav (Practice Tests, Study Guide,
  Resources dropdown with tools + 8 section guides, About, Log in/My dashboard, CTA), a full
  mobile menu, and a 3-column footer on every public page, from `scripts/sync-site-chrome.js`.
  New `resources.html` hub. A page-by-page copy/layout audit fixed stale and contradictory copy
  (test-intro now says answers lock in adaptive modes, category tables, recruiter leftovers,
  mode names), quiz UX (Finish Section / Submit Test labels, no flagging in CAT, tutor shows the
  correct answer), and study-guide bugs (section-practice timer, duplicate Rectangle cards).
- Search Console (export Sep 26, 2026, last 3 months): ~192 clicks, nearly all branded ("mission
  asvab"); non-brand clicks ~0. Impressions doubled after the Sep 5 resource pages (~9/day Aug to
  ~19/day Sep). Closest non-brand wins: math formula sheet (pos ~13), select-test/study-guide
  (high impressions, ~1% CTR; titles rewritten Sep 26). Unserved demand: "asvab score calculator"
  -> added asvab-score-calculator.html; FAQ gained miss-count, SAT conversion, sign-up answers.
- Section guides (Sep 26, 2026): 8 generated, indexable `asvab-<section>.html` pages (facts from
  section-config, full course lessons, 10 sample questions with answers; tag-5 items never
  published). Source: `scripts/build-section-guides.js`; `tests/unit/section-guides.test.js` fails
  on drift. Linked from the homepage resources band, sitemap, and llms.txt.
- Military jobs (Sep 26, 2026): all five branches' AFQT minimums and job score requirements in
  `js/job-requirements.js` (494 jobs, each branch citing its official source/edition), a matcher
  (`js/job-matcher.js`, `js/branch-composites.js` incl. official Air Force MAGE tables and Marine
  transforms), generated hub/branch/GT/99 featured job pages, `my-options.html` ("See my options"
  from results), and job matches on the score calculator. Details, sources, gaps and refresh
  cadence: `docs/job-requirements.md`. Re-check Search Console mid-Oct for job-page queries.
- APT-style AFQT Predictor (Sep 26, 2026): 20 adaptive AR/WK/PC/MK items (5 each, 25 min),
  same IRT pipeline, stored as `test_type = 'apt'`, labelled "Predicted AFQT (APT-Style)".
  Short-length penalty coefficients live in `penalty-table.js` `byLength[5]`.
- Hard-item expansion (Sep 26, 2026): +64 blind-verified items (MK +20, PC +20, WK +12, AR +12;
  tag 4-5). Simulated top-end bias at theta 2.5 roughly halved (PC -1.22 to -0.63, MK -0.67 to
  -0.32, WK -0.64 to -0.34).
- Per-item calibration (Nov 24, 2026): 551 AR/WK/PC/MK items got a fitted difficulty
  (`CALIBRATED_B`, generated by `scripts/calibration/fit-item-difficulty.js` from ~39k
  first-exposure answers) and section scales were re-fitted (AR .84, WK .79, PC 1.02, MK .80).
  Holdout prediction improved in all four sections. The diagnostic and tutor sessions with all four
  AFQT sections now report an estimated AFQT. Next lever: collect real APT/ASVAB scores to check
  the overall level, and calibrate GS/EI/AS/MC. The two bullets below are the superseded Sep state.
- Empirical calibration (Sep 26, 2026): section-level discrimination scales fitted on 449 real
  results (`A_SCALE`: AR 0.55, WK 0.35, PC 0.72, MK 0.66). Per-item calibration (`CALIBRATED`)
  still needs ~200+ answers per item (median today 5-20). Next data-driven lever: re-run
  `scripts/calibration/fit-discrimination.js` as traffic grows; add GS/EI/AS/MC scales.
- WK revision (Sep 26, 2026): 136 WK items rewritten in place (no antonym/off-tone distractors,
  shuffled keys), all blind-verified. Re-fit `A_SCALE.WK` on post-2026-09-27 data only
  (`docs/superpowers/notes/wk-revision-2026-09-26.md`).
- The 20-minute Starting-Point Diagnostic uses 18 balanced AR/WK/PC/MK questions and returns
  study priorities and an estimated AFQT percentile.
- The question bank has 966 questions across eight Mission ASVAB practice sections, with
  complete explanation coverage and four AFQT plus four technical study courses.
- Timed practice uses per-section CAT-style scored-question limits. General Science is
  15 questions in 12 minutes, following the [official CAT-ASVAB timing table](https://www.officialasvab.com/applicants/cat-asvab/).
- Mission ASVAB combines Auto/Shop into one AS practice section and omits Assembling
  Objects; the About page discloses the AO omission.
- **Scoring v2 (IRT), shipped on this branch Aug 2026:** quick/full (CAT) modes run a real
  3PL IRT pipeline — Owen Bayesian interim ability drives adaptive item selection during the
  test (answers lock, no going back, like the real CAT-ASVAB); a posterior-mode (MAP) theta
  per section feeds the official Segall (2004) theta→standard-score transforms, the official
  VE/AS composite formulas, a verbatim AFQTS→percentile table lookup, and the official Army
  line-score weight matrix (mean 100/SD 20). Only the per-item (a,b,c) IRT parameters are
  estimated (from a 1–5 difficulty tag + published pool statistics); everything downstream is
  official public math. Results carry a `scoring_version` tag (`irt-v2` vs. legacy null) and
  the results page shows a ±1 SE "likely range" band. See the November update above for diagnostic and tutor estimates. Full model: `docs/scoring-methodology.md`.

## Verification Baseline

- `npm test` — 329 node:test/jsdom checks (includes the tests/unit/seo-pages.test.js contract: every root page must join the inline-JS gate, e2e smoke list, sitemap, and share-metadata standard).
- `npm run test:e2e` — 14 Chromium checks, including all 136 pages under the production CSP, no-JavaScript lesson/contact access and narrow-screen job examples,
  then completes a 55-question guest AFQT flow, the 20-question APT-style predictor flow, and the
  18-question guest diagnostic/mission flow.
- `node scripts/validate-site.js` — question pools, explanations, course shapes, diagnostic blueprint,
  mission catalog targets, and scoring.
- `node scripts/check-no-inline-js.js` — strict CSP guard for every served page.
- GitHub CI runs unit, browser, data/scoring, inline-JS and distribution-build checks. Cloudflare Workers Builds independently builds and publishes `dist/`.
- `scripts/build-dist.js` excludes documentation, tests and developer configuration from the static output.
- Any change to an existing JavaScript file requires a `CACHE_VERSION` bump in
  `service-worker.js`. Bumps are cheap for returning visitors: content-hashed (`?v=`) entries are
  copied from the old cache, so only changed files are downloaded again. Production asset references use `/v/<hash>/` paths; legacy query-version handling remains supported.
- CDN request budget: the Hobby plan caps Vercel CDN requests at 1M/month (exceeded Nov 11, 2026,
  which paused the project). Every same-origin file per page view counts, even CDN-cached ones. Keep
  the service worker registered only on app pages (`js/sw-register.js`), never background-refresh
  `?v=` assets, and avoid adding new per-page script files where an existing one fits.

## Source-of-Truth Map

- Section names, counts, and timers: `js/section-config.js`
- Preset section lists and diagnostic blueprint: `js/test-config.js`
- Quiz behavior and persistence: `js/quiz-engine.js`
- Scoring model and limitations: `js/scoring.js`, `js/irt.js`, `js/irt-params.js`,
  `js/penalty-table.js` (generated), and `docs/scoring-methodology.md`
- Question and explanation content: `js/quiz-data.js` and `js/explanations.js`
- Study courses: `js/courses.js` and `js/courses-tech.js`
- Personalized next step: `js/mission-recommendations.js` and `js/mission-progress.js`
- Supabase client expectations: `js/auth.js`, `js/dashboard.js`, `js/admin.js`
- New database changes: `supabase/migrations/`
- Deployment/security headers: `vercel.json`
- Canonical production routing: Cloudflare Worker custom domain (`www`); bare domain redirects to `www`
- Release history visible to users: Recent Updates in `index.html`

## Known Constraints and Next Priorities

1. New personalized-mission schema changes are version-controlled under `supabase/migrations/`,
   but the older Supabase baseline, grants, policies, and RPC definitions still need a repository export.
2. The recruiter contact form (and its Google Apps Script lead endpoint) was removed on
   Sep 26, 2026 by owner decision; the CSP no longer allows script.google.com. Do not re-add
   lead collection without a privacy policy, contact method, and minor-age handling.
3. Account-synced flashcard progress and reminders remain intentionally deferred because they
   require new writable data surfaces and RLS design.
4. Large static question/course bundles are a future performance-splitting opportunity; keep
   graceful loading behavior and offline support when addressing it.

## Handoff Checklist

Before changing code, confirm current behavior in the source-of-truth files and relevant tests.
Before shipping, run all four verification commands, update affected documentation, add one
plain-language Recent Updates entry for user-visible work, bump the service-worker cache for
existing-JavaScript changes, and confirm the deployed production flow.
