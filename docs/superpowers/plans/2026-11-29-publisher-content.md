# Publisher content improvements

Scope approved in chat: improve job-page usefulness, expose full lessons, explain the independent publisher without a personal name, correct the privacy policy, and prepare support email forwarding.

## Design

Keep existing URLs and the navy/gold visual system. Add job-specific study applications and comparison questions, explain each actual score rule with illustrative arithmetic, and link directly to the lessons that support that rule. Preserve the source edition and explain its limits; publication updates do not imply source re-verification. No invented qualifications, hiring promises, training dates, or personal identity. Contact mail goes to support@missionasvab.org only after forwarding is verified.

## Plan

- [x] Add curated job preparation notes and rule-aware worked examples to the job generator. Test AND/OR, weighted sums, unsupported tests, missing notes and generated-page drift.
- [x] Add a static eight-subject lesson directory and study method to the study-guide landing view. Verify links and no-JS access.
- [x] Add About Mission ASVAB, content checks and correction instructions to the existing About page; keep the ASVAB reference content.
- [x] Correct privacy statements about advertising, analytics, storage and consent; publish a contact email only when operational.
- [x] Inspect Cloudflare Email Routing and existing MX records, create forwarding to the authorized Gmail, and verify activation. If access is unavailable, document the exact remaining step without publishing an unverified address.
- [x] Update the recent-updates feed and relevant docs, run unit/e2e/data/CSP/generator/build checks, and review the layout.

Release procedure: push to GitHub, wait for Workers Builds and CI, then verify the live lesson, contact, privacy and job pages. Report the observed outcome with the release result.

## Review focus

Alternative score paths must remain alternatives; special tests must never be presented as completed by a practice score. Examples must be labelled illustrative, not real score predictions. Links on job pages must respect their base URL. The personal Gmail/name must not enter served HTML. Email routing must preserve unrelated authentication mail DNS.


## Verification record

- 329 unit checks and 10 browser checks passed locally, including no-JavaScript lesson/contact access and a 390px job-page overflow check.
- Data, no-inline-JS, generated pages, shared chrome and distribution build checks passed.
- A separate reviewer checked the full change. Corrected a reading example to state causation explicitly rather than infer it from chronology.
- Cloudflare reports routing Enabled, the support rule Active and the destination Verified. Public MX and authoritative SPF records resolve. Delivery to an actual inbox has not been tested; sending as the support address is outside this inbound-forwarding setup.
- Ruling: retain existing job URLs and requirements, distinguish source editions from content-update dates, and label historical-code availability as a recruiter question. This improves usefulness without manufacturing current eligibility verification.
