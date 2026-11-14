# Stone Unknown · Automation Control Room

Handover from claude.ai chat, 14/11/2026. Current version: **v3.2**. Lives in GitHub, deploys on Railway.

## What this is
A single-page tool (`index.html`) that maps every monday.com automation and email on Stone Unknown's DJ Overview board, shows what each client receives and when, checks board data for problems, and lists fixes.

Owner: Jake Stone (Jacob Stone), Stone Unknown Entertainment PTY LTD, Perth WA.

## Rules for working on this project
- Plain English. No abbreviations.
- Dates always dd/mm/yyyy.
- Short, direct answers. No filler.
- **Read only on monday.com unless Jake confirms each change.** Never change confirmed bookings or existing Google Calendar events.
- **Version history:** every update bumps the version, adds an entry to the `VERSIONS` array in `index.html`, and saves a full copy to `versions/automation-map-vX.Y.html`. Roll back by restoring a copy and logging the rollback as a new version.
- Debug reports strip client names, emails and field values.

## Files
- `index.html` — the whole tool, self-contained (HTML, CSS, JavaScript, embedded email data).
- `data/emails.json` — every automation email (subject, recipient, body) keyed `WF <id>` (new workflows) or `Legacy <id>` (classic automations).
- `data/columns.json` — live column IDs on the board and their plain names.
- `versions/` — saved copies v2.7 to v3.2. Versions before v2.7 were never saved.
- `server.js`, `package.json`, `railway.json`, `.env.example` — hosting. `.env` is never committed.
- `test/run.js` — smoke test (`npm test`): mock monday API, Chromium loads the page, checks routes, read-only guard, all tabs.

## Live data: how it works now (v3.2)
`server.js` (Node, no dependencies) serves `index.html`, `data/` and `versions/`, and forwards GraphQL from the page's `q()` to `https://api.monday.com/v2` with the token from `MONDAY_API_TOKEN`. The token never reaches the browser. Mutations are rejected, so the tool is read only. Optional `APP_PASSWORD` puts a basic-auth password on the whole site.

Local: `cp .env.example .env`, add the token, `node --env-file=.env server.js`, open http://localhost:3000.
Railway: deploy from GitHub, set `MONDAY_API_TOKEN` and `APP_PASSWORD` as variables. `railway.json` sets the start command.

Same GraphQL queries as before (pages of 100 items, up to 40 pages). `window.claude` is gone.

## Brand (match stoneunknown.com)
Slate `#3D444A` header and buttons, cream page `#F5F2EC`, white cards, text `#222222`, font Montserrat. **No gold.** Logo: `https://assets.cdn.filesafe.space/LACm2eVahDodDJM6CioJ/media/67b6d1775f4d69685f0759b1.png` (alt "STONE UNKNOWN").

## Tabs
1. **Coming up** — live: every scheduled send for the next 7 / 30 / 90 days, by day and client. Click to see the email with that client's real details. Flags missing email address, same-day double-ups.
2. **Board health** — live checks: no email, bad email, no Event Category, category not matching Event Type, no Event Date, event passed but still in Booked Gigs, quote follow-ups finished with no booking, Quote Sent with no Quote Sent Date, duplicate email across active items.
3. **Client journey** — personas Walter (Wedding), Gary (General), Carley (Club) with avatars; pick an outcome; timeline strip, emails-by-stage chart, who-gets-what bar, full step list.
4. **Every automation** — searchable table with copy buttons for automation numbers.
5. **Fix list** — Issue / Fix / Automation Number (copy button), ticks saved per device.
6. **Versions** — log and saved copies.

## monday.com reference
- DJ Overview board: **1691336670**
- Other boards: Wedding Music Form, Wedding MC Form (managed by Harman), Accommodation board **7492590597**.

### Groups
gig = Enquiry · new_group87023 = Quote Sent · group_mknhh706 = Referral permission pending · duplicate_of_clubs = Booked Gigs · new_group57319 = Completed Events · group_mm8qw7pe = Completed Events - Past Seasons · new_group40870 = Delayed · new_group55979 = Agency Redirect · new_group15740 = Lost · new_group6603__1 = Subcontracted · new_group80253 = Unable · new_group5489 = Cancelled · new_group__1 = Melbourne Redirect · group_mm6m953p = Lost to Booked

### Booking Status values
Enquiry, Offer, Quote Sent - Replacement DJ, Deposit Requested, Booked (Deposit Paid), Booked (No deposit), Fully Paid, Completed, Delayed, Lost, Unable, Cancelled, Permission to redirect, Agency Redirect, Melbourne Redirect, Subcontracted.

### Key columns
status = Booking Status · event_type = Event Type · color_mm5y9kk8 = Event Category (email pathway: Wedding / General / Festival/Club) · enter_event_date = Event Date · date7 = Quote Sent Date · date2 = Delayed Date · date_mkygkyh1 = Redirect Date · text5 = Email · text1 = Mobile · location = Location · text66 = Event Time · numbers = Total (shown with "+GST") · status_1_mknaaa5q = Live Musician · link__1 = Itinerary Link · people__1 = People (Google Calendar sync).
Deleted columns still referenced in some automations: single_select6, text86, link_mkzb48x, date4, status_1_mkmsaww9, status_1_mkn3z6v8.
Formula columns do not resolve in automation emails.

### How the "off switch" works
Status changes to Booked, Fully Paid, Deposit Requested, Lost, Unable, Delayed and Agency Redirect push Quote Sent Date 1200 months forward, so the 1 / 3 / 7 / 14 day quote follow-ups never fire. Lost and Agency Redirect also push Redirect Date 9999 months to stop "Referral Permission 2". This is intentional.

## Decisions Jake has made
- "Thank you for your deposit!" on Fully Paid is correct: a deposit can be the full payment.
- Phase out Supermail; replace with HTML emails in monday's Message → HTML box.
- Monday AI credits banner is unrelated (these automations use Gmail and Supermail).

## Open question for Jake
A client who pays a deposit then the balance gets the "Thank you for your deposit" confirmation twice. Intended?

## Fix list (current)
**Fix first**
- Permission to redirect, Melbourne Redirect, Subcontracted, Cancelled, Stalled do not push Quote Sent Date, so quote follow-ups keep sending. Fix: add "push Quote Sent Date by 1200 months" to each. New rules needed.
- 3 weeks out every client gets 2 emails ("Schedule a call" has no event-type filter). Fix: delete 350287899, put the call link in the 3-week emails.
- DJ referral email still goes to alloccasionsdjhire@outlook.com.au (mailbox full, bounces). Fix: remove it. 7917482062.

**Tidy soon**
- Weddings get 2 emails the day after the quote. 254744810, 552519954.
- 5 "book a meeting" asks for weddings. Keep 6 weeks + 3 weeks. 7924186534, 7922082381.
- Two booking links (cal.com vs Google Calendar). 7922081907, 350287899.
- Run sheet reminder date blank (uses deleted date4). 348563103.
- Wrong timezones (Africa/Lagos, Europe/Madrid). Set Australia/Perth. 125319694, 506689413.
- Anniversary emails miss Completed Events - Past Seasons. 7921326867, 7921326912.
- Review emails at +2 and +14 days share one subject. 7922083082.
- Music Form board: Harman pinged twice at 2 weeks; 5-day rule can flip Done back to Working on it.
- MC Form board: no alert on new submission; same 5-day reset risk.

**Clean up**
- Delete dead or switched-off rules: 385501802, 389519703, 254412897, 125616959, 254745330, 356127382, 356127866, 7926429128.
- Remove dead field tokens (single_select6, text86, link_mkzb48x) from 24 emails.
- Duplicate MC rule: delete 528987433.
- Accommodation item date blank (deleted date4): 343081853.
- 22 Event Category rules could be 3.

## Testing
`npm test` runs the smoke test. Syntax: extract the `<script>` blocks and run `node --check`. Functional: stub `document`, `localStorage`, `matchMedia` and `window.claude`, feed mock board items, call `render()`, `upcoming()`, `health()`, `openLive()`. Test bad dates (with a time, year 2124, garbage text).
