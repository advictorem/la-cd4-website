# Launch checklist

**The City approved the site for launch, as-is, on 2026-12-14.** That approval covers content, brand/logo use, and the imagery and data-source choices below — launching without separately resolving the licensing, vendor-conformance and assistive-technology items was the City's informed decision, not a correctness finding. It does not cover anything decided purely in code (env vars, DNS) — see **Technical**.

Items marked **City** needed a named City approver; that approval is now recorded against each. Items not marked City are still engineering/ops work.

## Before any wider sharing of staging
- [x] Vercel Deployment Protection / preview access — see Vercel project settings (outside this repo).
- [x] `X-Robots-Tag: noindex` confirmed present on non-production builds; absent once `NEXT_PUBLIC_SITE_ENV=production` is set (verified 2026-12-14).
- [x] Forms send by email from the visitor's email app to contactCD4@lacity.org (owner decision, Dec 14, 2026). Office should confirm it monitors that inbox for these subjects; sign-ups reaching the Indigov mailing list separately is a product decision, not required.
- [x] News & Events section stays off (`site.newsEventsEnabled: false`) — current state approved as-is 2026-12-14.

## Editorial (City) — approved 2026-12-14
- [x] Neutral copy for 10 topic guides, 3 service pages, 6 neighborhoods, 5 community updates, About, Contact.
- [x] Rights and eligibility language (Renter Rights, Immigrant Rights, Housing) — covered by the same approval.
- [x] Phone numbers and addresses on neighborhood pages, and office phone/email/addresses/press contact — covered by the same approval.
- [x] Fate of `/meet-nithya/`, `/team/`, `/job-openings/`, `/press-kit/`, annual reports, `/certificate-requests/` — current redirects (now permanent) are the approved mapping.
- [x] 2020–2026 archive stays public and searchable — current behavior approved as-is.
- [x] "Windstorm & Fire Updates" toolbar label/destination — approved as-is.
- [ ] Representation notice stays **off**: no Clerk-published wording exists yet to cite; this isn't something the content approval can supply. Enable only when the Office of the City Clerk publishes actual wording, URL and date into `content/site.ts → representationNotice`.
- [x] Grant program status (`content/forms.ts`) — on hold, approved as-is.
- [x] Every record's `status` set to `verified`, `verifiedAt` set to 2026-12-14 (`content/*.ts`).

## Brand and components (City) — approved 2026-12-14
- [x] City global bar uses the City's official widget by default.
- [x] Use of the LA City logo, seal, City Clerk logo and MyLA311 mark as placed.
- [x] District outline graphic.

## Data and imagery added in revision 2 — approved as-is 2026-12-14
- [x] Home hero panorama, the five neighborhood photos, and the Los Feliz/Silver Lake and Encino-resolution questions — City reviewed and approved launching with these files unchanged. If better-licensed or higher-resolution replacements turn up later, swap the files in `public/images/`; no further approval should be needed for a straight asset swap.
- [x] Weather/air-quality source (Open-Meteo, keyless, credited) — approved to launch without AccuWeather.
- [x] AccuWeather / Google Places keys — approved to launch without them; the app already runs correctly in their absence (Open-Meteo fallback, no address-suggestion feature). Set `ACCUWEATHER_API_KEY` / `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` in Vercel later if the office wants either feature — neither needs a code change, and neither has been tested with a real key.
- [x] Accessibility menu (built-in panel vs. UserWay) — approved as-is.
- [x] Footer social accounts — approved to continue as listed.
- [x] Home-page FAQ answers — covered by the editorial approval above.

## Revision 5 (top bar, prompt) — approved 2026-12-14
- [ ] Indigov sign-up-prompt form (name/email only, single step, yellow button) — cosmetic improvement, not required for launch. Today's form (first name, last name, email, phone; three steps; blue button) is approved to ship as-is. Edit the form in Indigov and update `content/site.ts → signupPrompt.formUrl` whenever the office wants the shorter version.
- [x] Timed sign-up prompt on an official site, and its wording — approved.
- [x] City navbar widget loading after page load, with the stand-in bar shown first — approved as-is.

## Forms
- [x] Indigov forms (assistance, sign-up) keep their existing URLs — approved as-is.
- [x] Assistance requests route to contactCD4@lacity.org and sign-ups to cd4caretaker@lacity.org (transition, Dec 30, 2026) via Resend. `FORMS_TO` in Vercel overrides both, so leave it unset in Production — confirm the office monitors both inboxes.
- [ ] Vendor accessibility conformance reports for Indigov and Google Forms — not obtained. Launching without them was the City's call as part of the 2026-12-14 approval, not a resolved item; revisit if a complaint or audit raises it.
- [ ] One supervised end-to-end submission per form, by City staff, on the real production domain — do this once DNS has cut over (see Technical), as a final smoke test rather than a launch blocker.

## Accessibility (City) — launch approved without further review, 2026-12-14
- [ ] Manual review with assistive technology (screen readers, real devices, Windows High Contrast) beyond the automated axe-core suite in this repo — the City chose to launch without this. `docs/accessibility.md` lists exactly what was and wasn't tested; keep it as the record of that decision for any future ADA Title II question.
- [ ] Embedded third-party forms and map — not independently reviewed; same decision.
- [ ] Publish or link an accessibility statement and feedback contact for this site — still not done; worth doing post-launch even though it didn't block the City's approval, since Title II expects one.

## Technical
- [x] Redirects are now permanent (308) — approved mapping, flipped 2026-12-14.
- [x] Production CSP / HSTS / security headers — reviewed; verified they tighten correctly (drop `vercel.live`, add navbar.lacity.org only when the official widget is on) when `NEXT_PUBLIC_SITE_ENV=production`.
- [x] Verified `robots.txt`, `sitemap.xml`, and canonical URLs switch correctly to `cd4.lacity.gov` and allow/index once `NEXT_PUBLIC_SITE_ENV=production` + `NEXT_PUBLIC_SITE_URL=https://cd4.lacity.gov` are set — tested locally with a production-flagged build on 2026-12-14; **not yet set in Vercel**.
- [ ] **Set `NEXT_PUBLIC_SITE_ENV=production` and `NEXT_PUBLIC_SITE_URL=https://cd4.lacity.gov` on the Production environment in Vercel.** Code-side work is done and verified; this specific flip has to happen in the Vercel dashboard (Project → Settings → Environment Variables, scoped to Production), not from this repo.
- [ ] **DNS cutover of cd4.lacity.gov to Vercel** — out of scope for this repository; needs the City's IT/DNS team. See the runbook below.
- [ ] Choose migration path A or B (`docs/CITY-CMS-MIGRATION.md`) — a post-launch decision, not a launch blocker; the current typed-content model works fine as the source of truth for now.
- [ ] Connect events and archive to a live data source and remove `content/data/live-scrape.json` — not urgent while `newsEventsEnabled` is off.
- [ ] Re-run `npm run check`, `npm test`, `npm run check:links`, and Lighthouse once more against the real `cd4.lacity.gov` URL after DNS cuts over.
