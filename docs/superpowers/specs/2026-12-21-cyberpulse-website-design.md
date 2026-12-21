# CyberPulse 2027 Conference Website: Design

**Date:** 2026-12-21
**Status:** Draft for approval
**Mockup:** `.superpowers/brainstorm/7305-1797884341/content/design-system-v2.html` (hero option **A, "Signal line"**, was chosen)

---

## 1. Intent

CyberPulse 2027 is an inaugural International Conference on Cybersecurity, AI, and Cyber-Physical Systems. It is **organized and hosted by Futuregen Research Foundation (India)**. The **venue is Messiah University** (Mechanicsburg, Pennsylvania), which Futuregen pays for venue and catering. The conference runs in **July 2027 (exact dates TBD)**. Messiah is a venue provider only: it is not an organizer, host, or sponsor. It is hybrid: attendees and authors can take part in person or remotely.
Tagline: *"Where Intelligent Defense Meets Connected Systems."*

**Audience:** university faculty, PhD researchers, IEEE members, and industry security, cloud, and AI professionals worldwide.

**Why this site exists:** it is the conference's public home and its operations backbone. It has to:
1. Attract paper submissions quickly. The CFP must be public by mid-January 2027 for a March 15 deadline.
2. Take paid registrations through PayPal and give organizers a reliable, exportable record of who paid for what.
3. Let the organizer (who is not a full-time developer) update speakers, committees, schedule, dates, sponsors, and fees through an admin page, with no code changes.
4. Look modern, tech-forward, and authoritative, using a navy/blue/gold palette inspired by Messiah University's colors, while making clear that Futuregen Research Foundation organizes the conference.

## 2. Goals, non-goals, anti-goals

**Goals**
- Ship in two launches (see §11): **Launch 1** (CFP-ready content site plus admin) around **Jan 18, 2027**, and **Launch 2** (registration, PayPal, keynotes, schedule) around **Apr 15, 2027**.
- Secure, server-verified PayPal payments for tiered, date-dependent pricing (Early Bird vs Regular, In-person vs Virtual).
- A `/admin` area with per-user logins for managing registrations and frequently changing content.
- Fully responsive and accessible (WCAG 2.1 AA).
- Fast, SEO-friendly public pages.

**Non-goals (v1)**
- Hosting paper submissions or peer review. That happens in EasyChair or Microsoft CMT; the site links out.
- Streaming or recordings. Virtual attendees get meeting links from organizers by email, outside the site.
- Automatic visa-letter generation. The site collects requests; organizers write and send the letters.
- Discount or coupon codes, group or bulk registration, multi-currency pricing (USD only; PayPal converts).
- Editing long-form static pages (About, CFP guidelines, Venue prose) through the admin. These live in code for v1.
- Attendee accounts or logins. Only organizers log in.

**Anti-goals (would make this a failure even if it "works")**
- A payment amount that the browser can influence, or a registration marked paid without server-side confirmation from PayPal.
- Looking like a dated academic template, or like an unbranded generic tech site.
- Showing IEEE, Scopus, or Messiah logos without the required approvals, or implying that Messiah University organizes, hosts, or endorses the conference.
- An admin so awkward that the organizer falls back to asking a developer for every change.

## 3. Constraints

- **Hosting:** a **new Hostinger Business Web Hosting** plan on a new Hostinger account, so the organizer's existing Premium-plan sites stay untouched. Business supports Node.js apps (and so Next.js) and includes MySQL, email accounts, and free SSL. The conference domain should be registered on the same account.
  - Node.js on Business is a managed environment with limited memory and CPU. Keep the app lean: no heavy server-side image processing, no background worker processes.
- **Database:** Hostinger-provided **MySQL** (not Postgres).
- **Timeline:** today is Dec 21, 2026. Launch 1 is around Jan 18, 2027, so roughly 4 weeks.
- **Brand:** palette inspired by Messiah University's colors (see §7). Messiah is named only as the **venue** ("Venue: Messiah University, Mechanicsburg, PA"); no Messiah logo, no "hosted by" wording, and no Messiah brand typeface. Any use of Messiah's name or logo beyond stating the venue follows the venue agreement or Messiah Marketing's approval (design@messiah.edu). **Futuregen Research Foundation** is shown as organizer (logo to be supplied).
- **IEEE:** until IEEE technical co-sponsorship is granted, the site says "IEEE technical co-sponsorship requested" and shows no IEEE logo. The same applies to Scopus and indexing claims.
- **CPE credits:** worded as *eligible for self-reported CPE credits (e.g., ISC2)*, not as credits the conference issues.

## 4. Approaches considered

| Approach | Summary | Trade-off | Verdict |
|---|---|---|---|
| **A. Single Next.js app** | Public site, `/admin`, and PayPal server routes in one Next.js app on Hostinger Business; Drizzle ORM on Hostinger MySQL; Auth.js for organizer logins | We build admin screens ourselves (modest with shadcn/ui); one deploy, nothing external | **Chosen** |
| B. Next.js + Payload CMS | Embedded headless CMS gives an admin for free | No official MySQL support, so it needs an external DB; heavier memory footprint on shared Node hosting | Rejected: fights the hosting choice |
| C. Separate backend (Express) + Next.js | Two apps | Two deploys to keep in sync; Business plan limits app count; no benefit at this scale | Rejected |
| (Earlier) Laravel on existing Premium plan | PHP stack, Filament admin | Organizer chose to buy a new Business plan instead, keeping the requested modern React stack | Not pursued |

Earlier options the organizer decided against: no-database "email + PayPal dashboard only" (they chose **managed registrations**); files-in-code or external CMS for content (they chose **edit through the admin page**); remote-tier-only or full virtual platform (they chose **remote tier + remote presenting for authors**).

## 5. Decisions (organizer's)

- Registrations are **stored and managed** in a database, with an admin view, filters, and CSV export.
- Frequently changing content is **edited through the site's own admin page**.
- **Hostinger**, on a **new Business plan** on a new account.
- **Hybrid model:** in-person and virtual pricing for every tier; authors can choose to present remotely; virtual sessions marked in the schedule.
- **Proposed deadline calendar accepted** (§11).
- **Organizer is Futuregen Research Foundation (India); Messiah University is the venue only.**
- Visual basis: a palette inspired by Messiah University's brand colors, which the organizer liked in the mockup. Messiah's font and logo are dropped now that Messiah is only the venue (builder's call).
- **Hero direction A ("Signal line"):** an animated ECG/heartbeat wave across the bottom of the navy hero.

## 6. Architecture (builder's proposal, accepted at the approach level)

- **Framework:** Next.js (App Router, current stable), TypeScript, React Server Components for public pages.
- **Styling and UI:** Tailwind CSS, shadcn/ui (Radix primitives), Framer Motion (`motion`) for restrained animation.
- **Data:** Drizzle ORM + `mysql2` against Hostinger MySQL. Migrations are checked into the repo.
- **Auth (admin only):** Auth.js with a credentials provider (email + bcrypt-hashed password), database sessions or JWT. Each organizer has their own account. Roles: `admin` (everything, including user management) and `editor` (content only, no registrations or payments).
- **Payments:** `@paypal/react-paypal-js` on the client; PayPal **Orders v2 REST API** called only from server code (route handlers or server actions).
- **Email:** SMTP through the Hostinger mailbox on the conference domain (for example `registration@…`) using Nodemailer. Used for receipts and organizer notifications.
- **Content freshness:** public pages are statically rendered or cached and revalidated on demand (`revalidatePath` or `revalidateTag`) when an admin saves. Changes appear within seconds; no redeploy.
- **Uploads:** speaker, committee, and sponsor images are uploaded through the admin, size-limited (≤ 2 MB, JPG/PNG/WebP), and stored on the server's persistent disk **outside the build output**, so redeploys don't wipe them. Images are served at pre-set display sizes; no heavy runtime optimization.

### Proposed folder structure
```
src/
  app/
    (public)/            # layout with nav/footer
      page.tsx           # Home
      about/ call-for-papers/ committees/ keynotes/ program/
      submission/ registration/ registration/confirmation/[regNo]/
      venue/ contact/ visa-letter/
    admin/               # protected layout
      page.tsx           # dashboard
      registrations/ visa-requests/ speakers/ committee/
      sessions/ dates/ sponsors/ pricing/ settings/ users/
    api/
      paypal/create-order/route.ts
      paypal/capture-order/route.ts
      paypal/webhook/route.ts
      auth/[...nextauth]/route.ts
  components/ ui/ (shadcn)  site/ (Hero, PulseLine, Countdown, Timeline, PricingTable, SessionCard…)  admin/
  db/ schema.ts  index.ts  migrations/
  lib/ pricing.ts  paypal.ts  email.ts  auth.ts  validation.ts (zod)
  content/               # long-form static page copy (MDX or TSX)
public/                  # static brand assets, template downloads
```

## 7. Design system

A palette inspired by the Messiah University colors (messiah.edu/visual-identity), so the site feels at home with its venue, with a technical edge. Colors alone don't imply endorsement; the site uses no Messiah logo or brand typeface.

**Colors**

| Token | Hex | Source | Use |
|---|---|---|---|
| `navy` | #002856 | Messiah Institutional Navy, PMS 295 | Hero, headings, footer |
| `navy-deep` | #001A3A | derived | Hero gradient base |
| `navy-700` | #2E4B76 | messiah.edu web theme | Borders on dark, gradient strip |
| `blue` | #1C8AC2 | Messiah Light Blue, PMS 2925 | Links, pulse line, Cybersecurity track |
| `sky` | #75ADCF | messiah.edu web theme | Accents and kicker text on dark |
| `gold` | #E5AE3A | Messiah tertiary, PMS 142 | Primary CTA, "Virtual" badge |
| `purple` | #614495 | Messiah tertiary, PMS 268 | AI track |
| `teal` | #0B7367 | Messiah tertiary, PMS 562 | Cyber-Physical Systems track |
| `gray` | #5B6770 | Messiah Gray, PMS 431 | Secondary text |
| `paper` | #F4F6FB | messiah.edu web theme | Light section background |
| `ink` | #1A2437 | messiah.edu web theme | Body text |

The Industry & Practice track uses `navy` (or `gray`) as its track color; builder's call. All text and background pairs must meet AA contrast. Gold is only for text on navy or large fills, never small text on white.

**Type**
- Headings: a free humanist sans with a confident technical feel, loaded through `next/font` (builder's choice; e.g. **Space Grotesk**, Cabin, or Lato). Messiah's licensed brand font Priori is **not** used.
- Body: **Noto Sans** (free).
- Technical accents: **JetBrains Mono** for dates, times, countdown, session codes, and `// kicker` labels.

**Motifs and patterns** (see mockup v2)
- Navy hero with soft radial light-blue glow, an animated SVG ECG "signal line" (Option A), and a beating dot in the logo.
- A navy-to-light-blue gradient strip between dark and light sections (signature divider).
- Pillar cards with a numbered icon tile and a bottom accent bar in the track color.
- Session cards with a left border in the track color; JetBrains Mono time and room line; gold "Virtual" chip.
- Filter chips (pill buttons) for the schedule.
- Gold primary button, outlined white secondary button on dark; navy primary on light.
- All animation respects `prefers-reduced-motion` (the pulse line is static; the countdown still ticks).

**Header and footer:** the CyberPulse wordmark with "Organized by Futuregen Research Foundation" (Futuregen logo when supplied), main navigation, and a "Register" button. The footer has contact details, quick links, the sponsor row, the organizer line (Futuregen Research Foundation, India), and "Venue: Messiah University".

## 8. Information architecture

Primary nav (desktop): **About · Call for Papers · Program ▾ (Keynotes, Schedule) · Committees · Venue · Contact · [Register]** (gold button). Submission is reachable from the CFP page and the hero "Submit Paper" button. Sponsorship sits under Contact.
Before Launch 2, "Register", Program, and Keynotes show "Opening April 2027" states rather than broken pages.

| # | Page | Key content | Data source |
|---|---|---|---|
| 1 | **Home** | Hero (live countdown to conference start, dates and location, Submit Paper / Register Now); 3 pillars; indexing and sponsor strip (placeholders); keynote preview (up to 3); interactive Important Dates timeline (past dates dimmed, next date highlighted) | Settings, dates, speakers, sponsors from DB |
| 2 | **About** | Mission, scope, inaugural vision, organizer (Futuregen Research Foundation), organizing partners, venue (Messiah University) | Code (`content/`) |
| 3 | **Call for Papers** | 4 tracks (Applied & Trustworthy AI; Cloud & Network Security; Cyber-Physical Systems & IoT; Industry & Practice) with topic lists; IEEE template guidelines; page limits; CPE note for industry presenters; key dates | Code; dates from DB |
| 4 | **Committees** | General Chair, TPC Chair(s), Organizing Committee, International Advisory Board: cards with photo, name, title, affiliation, country | DB |
| 5 | **Keynotes** | Speaker cards; modal with full bio and talk abstract | DB |
| 6 | **Program** | Multi-day agenda; filter by Day, Track, Room, In-person/Virtual; session cards with time, room, track, chair, papers or speakers | DB |
| 7 | **Submission** | Step-by-step guide; anonymization guidance for industry case studies; downloadable templates (IEEE Word/LaTeX links); EasyChair/CMT link-out (URL set in admin) | Code; link from DB settings |
| 8 | **Registration** | Pricing table; registration form; PayPal checkout; confirmation page | Pricing from DB |
| 9 | **Venue & Travel** | Messiah University venue, map, nearby hotels, airports (MDT Harrisburg, plus PHL, BWI), Amtrak (Harrisburg / Mechanicsburg area), parking; visa letter process with link to request form; note recommending the remote option if a visa may not arrive in time | Code; hotel list could be DB later |
| 10 | **Contact & Sponsorship** | Contact form (emails organizers; stored in DB); organizing email; sponsor tiers (Platinum, Gold, Silver) with benefits; current sponsors | Sponsors and tiers from DB |
| — | **Visa letter request** | Form: registration number, passport name, nationality, passport no., DOB, paper ID/title, embassy location | DB |

## 9. Registration and PayPal

### Payment method (organizer's direction + builder's call)
- **PayPal only, in USD.** The organizer expects most registrants (US and international) to pay in USD through PayPal. No second gateway in v1.
- **Merchant:** Futuregen Research Foundation's PayPal Business account, **registered in India** (confirmed by organizer). PayPal therefore cannot take payments from payers in India (PayPal ended domestic Indian payments in 2021). For those few registrants, the registration form shows a **"Paying from India? Pay by bank transfer"** path. It saves the registration as `pending`, shows Futuregen's bank and UPI details (set in admin settings), and the organizer marks it `paid_offline` in admin once funds arrive. That uses the existing offline-payment status, so there is little extra to build. Adding Razorpay later remains possible.
- Futuregen's accountant should confirm how PayPal payments are withdrawn into its Indian bank account under Indian foreign-exchange rules. That is a process matter outside the website.
- Receipts show Futuregen Research Foundation's legal name, address, and registration/tax IDs as the payee.

### Pricing model
- Categories: **Author, Student/IEEE Member, Industry Professional, Attendee/Listener**.
- Each has 4 prices: {In-person, Virtual} × {Early Bird, Regular}. All are set in admin, in USD.
- **Early Bird cutoff** is a single admin-set date/time (default **May 31, 2027, 23:59 US Eastern**).
- **Registration closes** at an admin-set date/time (default **Jul 1, 2027**); after that the form is disabled.
- **Papers and author registration (organizer's decision):** each accepted paper must be covered by **one Author registration from one of its authors**. One Author registration covers its first paper. **Each additional paper costs a flat extra-paper fee**, set in admin (one USD amount, the same for in-person and virtual and for both price periods; builder's call). Co-authors who also attend register in a non-Author category.
- A pure function `getPrice(category, mode, now, extraPaperCount)` in `lib/pricing.ts` is the only source of truth, used both to render the table and on the server when creating an order. The server derives `extraPaperCount` from the validated paper IDs (number of papers − 1), never from a client-sent number.

### Registration form fields
Full name, email, affiliation/organization, job title (optional), country, phone (optional), category, attendance mode (in-person/virtual).
- **Author:** one or more paper IDs (from EasyChair/CMT). Each ID is checked against the **accepted papers list** (see admin); unknown IDs and papers already covered by a paid registration are rejected with a clear message. Titles fill in automatically from the list. There is a "present remotely" choice for each paper. The price summary shows the extra-paper fees as they are added.
- **Student/IEEE Member:** IEEE member number or student ID/institution (verified manually by organizers later).
- Dietary needs and accessibility requests (in-person only, optional).
- "I will need a visa invitation letter" checkbox, which links to the visa request form after payment.
- Consent checkbox (privacy policy / terms). Validated with zod on both client and server.

### Payment flow (server-verified)
1. The user completes the form and clicks the PayPal button.
2. `createOrder` calls **`POST /api/paypal/create-order`** with the form data (no price). The server:
   validates input → computes price with `getPrice` → inserts a `registrations` row with status **`pending`** and a generated registration number (format `CP27-0001`) → creates a PayPal order (`intent: CAPTURE`, `amount` = server price, `custom_id` = registration id, `invoice_id` = reg number) → stores the PayPal order id → returns the order id.
3. The user approves in the PayPal popup.
4. `onApprove` calls **`POST /api/paypal/capture-order`** with the order id. The server captures the order with PayPal, then **verifies** status `COMPLETED`, captured amount and currency match the stored price, and `custom_id` matches, and that none of the registration's papers was covered by another paid registration in the meantime (if one was, the registration is still marked paid but **flagged "duplicate paper"** in admin for the organizer to resolve, usually by refunding in PayPal) → marks the registration **`paid`**, stores capture id, payer email, and paid timestamp → sends a receipt email to the registrant and a notification to organizers → returns the reg number.
5. The browser goes to `/registration/confirmation/[regNo]` (shows a summary; unguessable enough or protected by a token, builder's call).
6. **Webhook** `POST /api/paypal/webhook` (`PAYMENT.CAPTURE.COMPLETED`, `PAYMENT.CAPTURE.REFUNDED`, `PAYMENT.CAPTURE.DENIED`), with signature verification through PayPal's verify-webhook-signature API. It reconciles cases where the browser closed before capture finished, and records refunds. Handlers are idempotent.
- Abandoned `pending` rows are kept but filterable; the admin can hide or delete stale pending rows.
- Errors (declined, cancelled) show a clear message and let the user retry without retyping the form.

### Statuses
`pending` → `paid` → (`partially_refunded` | `refunded`). Admin-only: `paid_offline` (for institutions paying by check or wire; the organizer creates or marks the registration manually, **builder's proposal**) and `cancelled`.

### Refunds (builder's call)
Organizers issue refunds, full or partial, in the **PayPal dashboard**. The site does not call PayPal's refund API in v1. The `PAYMENT.CAPTURE.REFUNDED` webhook records the refund amount (`refunded_amount_cents`) and sets `partially_refunded` or `refunded`. Revenue totals subtract refunds. The admin can also record a refund manually for `paid_offline` registrations.

### Capacity (builder's call)
There is no automatic in-person cap in v1. The dashboard shows live in-person and virtual counts. Admin settings have separate switches to close **in-person** registration or **all** registration, so the organizer can stop in-person sales by hand when the venue is full. The virtual option stays open.

### Environments
- `PAYPAL_ENV=sandbox|live`, `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_WEBHOOK_ID`; `NEXT_PUBLIC_PAYPAL_CLIENT_ID` for the JS SDK. The API base URL is derived from `PAYPAL_ENV`.
- Local and staging use **sandbox**; production uses **live**.
- **Staging (builder's call):** a second Node.js app on the same Hostinger Business plan (which allows up to 5) at a subdomain such as `staging.<domain>`, with its own MySQL database, PayPal sandbox keys, and `noindex`. Every change is tested there before production. The Hostinger plan and the domain must be bought, with access given to the builder, before Phase 1 starts. This is the first task on the critical path. Secrets exist only in Hostinger's environment variable settings, never in the repo. An `.env.example` documents every variable.
- The organizer needs a **PayPal Business account** and a REST app (sandbox + live credentials) from developer.paypal.com.

### Receipt
An HTML email with the reg number, name, category, attendance mode, amount, date paid, and PayPal transaction id, plus the conference name and organizer contact. It is also viewable on the confirmation page. A PDF receipt is not in v1.

## 10. Admin (`/admin`)

Protected; per-user accounts; `admin` / `editor` roles (§6). The first admin account is created with a seed script.

| Section | Capabilities | Role |
|---|---|---|
| Dashboard | Counts by status, category, mode; revenue total; latest registrations; next deadline | admin |
| Registrations | Table with search and filters (status, category, mode, author/presenting remotely, visa needed); detail view; edit non-payment fields; mark `paid_offline`/`cancelled`; record refunds; **CSV export** of the filtered set | admin |
| Accepted papers | **Import CSV** exported from EasyChair/CMT (paper ID, title, authors, author emails, track); edit or add by hand; each paper shows **covered / not covered** by a paid Author registration and by whom; filter "not covered"; CSV export (for proceedings finalization and chasing unregistered authors) | admin |
| Visa requests | List, linked to registration; status (requested / letter sent); CSV export | admin |
| Speakers / Keynotes | CRUD; photo upload; bio, talk title, abstract; featured on home; order | editor |
| Committee | CRUD; group (General Chair, TPC Chair, Organizing, Advisory Board); photo, name, title, affiliation, country; order | editor |
| Sessions (Program) | CRUD; day, start and end time, room, track, type (keynote/paper/panel/break), title, chair, speakers/papers (free text), virtual flag | editor |
| Important dates | CRUD; label, date, optional "extended" flag; drives home timeline and CFP | editor |
| Sponsors | CRUD; tier, logo, URL, order; tier benefits text | editor |
| Pricing | Edit the 16 prices and the extra-paper fee; Early Bird cutoff; registration open/close | admin |
| Settings | Conference start/end datetime (drives countdown); location line; submission system URL; contact emails; "registration open" master switch; IEEE status text | admin |
| Users | Invite or create organizer accounts; reset passwords; set role | admin |
| Contact messages | Read submissions from the contact form | admin |

## 11. Timeline and phased roadmap

**Proposed deadline calendar (organizer accepted; all editable in admin):**

| Milestone | Date |
|---|---|
| Launch 1 live | ~Jan 18, 2027 |
| Paper submission deadline | Mar 15, 2027 |
| Launch 2 live | ~Apr 15, 2027 |
| Acceptance notification | Apr 30, 2027 |
| Visa letter request deadline | May 15, 2027 |
| Camera-ready + author registration deadline | May 31, 2027 |
| Early Bird ends | May 31, 2027 |
| Full program published | ~Jun 15, 2027 |
| Regular registration closes | ~Jul 1, 2027 |
| Conference | July 2027 (TBD) |

**Phases**
1. **Foundation and design system:** scaffold Next.js/TS/Tailwind/shadcn; brand tokens, fonts, layout (header, footer, mobile nav), Hero with PulseLine and Countdown, base components; MySQL + Drizzle schema; Auth.js + admin shell; deploy pipeline to Hostinger confirmed working **early** (de-risk hosting).
2. **Content pages + admin (gives Launch 1):** Home, About, CFP, Committees, Submission, Venue, Contact; admin for committee, dates, sponsors, settings, users, contact messages; Launch 2 pages in "coming soon" state; basic SEO. **Launch 1.**
3. **Registration, PayPal, program (gives Launch 2):** pricing admin and table; registration form; PayPal create/capture/webhook; receipts; registrations and visa admin with CSV; Keynotes + speakers admin; Program + sessions admin with filters. Full sandbox test pass, then switch to live. **Launch 2.**
4. **Polish and SEO:** metadata and Open Graph images per page, `sitemap.xml`, `robots.txt`, JSON-LD `Event` schema, accessibility audit (axe + keyboard + screen reader spot checks), Lighthouse ≥ 90 on mobile, performance tuning, 404/500 pages, analytics (privacy-friendly; builder's choice).

## 12. Mobile and accessibility

- **Navigation:** below `lg`, a hamburger opens a full-height sheet (shadcn Sheet) with large tap targets; the Register button stays visible in the header bar.
- **Hero:** stacks vertically; countdown in a 4-up compact row; pulse line scales with the SVG `viewBox`.
- **Pricing:** desktop shows a table with categories as rows and Early Bird/Regular columns, plus an **In-person / Virtual toggle** above it. Mobile shows one card per category with both prices, the current one highlighted, and the same toggle. The active price period is labeled ("Early Bird until May 31").
- **Schedule:** desktop shows day tabs, filter chips, and session cards in a time-ordered list (a room-by-time grid is optional). Mobile shows sticky day tabs, filters in a bottom sheet, and a single-column card list. Filter state lives in the URL query string, so a filtered view is shareable.
- **Timeline:** horizontal on desktop, vertical on mobile.
- **Modals** (speaker bios) are full-screen sheets on mobile.
- **Accessibility:** semantic landmarks; skip link; visible focus rings; all interactive components keyboard-operable (Radix); AA contrast; alt text required for every uploaded image (enforced in admin); form errors announced (`aria-live`) and tied to fields; the countdown has an accessible static date and does not announce every second; `prefers-reduced-motion` respected.

## 13. Data model (sketch)

`users` (id, name, email, password_hash, role) · `settings` (key/value or single row) · `important_dates` · `committee_members` · `speakers` · `sessions` · `sponsors` · `sponsor_tiers` · `pricing` (category, mode, period, amount_cents) · `pricing_config` (extra_paper_fee_cents, early_bird_ends_at, reg_opens_at, reg_closes_at) · `registrations` (id, reg_no, status, category, mode, personal fields, member_id, amount_cents, currency, paypal_order_id, paypal_capture_id, payer_email, paid_at, refunded_amount_cents, refunded_at, needs_visa, created_at) · `papers` (edition, paper_id, title, authors, author_emails, track, status) · `registration_papers` (registration_id, paper_id, presenting_remotely; a paper may be linked to at most one `paid`/`paid_offline` registration) · `visa_requests` (registration_id, passport fields, status) · `contact_messages` · `payment_events` (raw webhook log, for idempotency and audit).

**Reuse across years (builder's call):** content and registration tables carry an `edition` column (e.g. `2027`). The active edition is a setting, and the registration prefix comes from it (`CP27-`, `CP28-`). This is cheap insurance so the site can be reused for CyberPulse 2028; v1 has no multi-edition UI.

Money is stored in integer cents. Times are stored in UTC and displayed in **US Eastern**.

## 14. Privacy and security

- Passport details in visa requests are sensitive: admin role only, never emailed in full, and deleted after the conference (retention note in privacy policy; builder adds a purge action).
- Rate-limit public form endpoints; honeypot field on contact and registration; CSRF protection through Auth.js and same-origin checks.
- Server-side validation on every endpoint; never trust client-sent price, status, or ids.
- Privacy policy and terms (refund policy) pages. **Content to be supplied by organizer.**
- HTTPS everywhere (Hostinger SSL).

## 15. Left to the builder

- Exact library versions; Drizzle vs Prisma is settled on Drizzle unless a Hostinger incompatibility appears.
- Whether `settings` is key/value or a single typed row.
- Industry & Practice track color.
- Free fallback heading font, if Priori Sans is not licensed in time.
- Confirmation page protection approach.
- Analytics tool.
- Whether the program view also offers a room-by-time grid on desktop.
- Exact upload storage path on Hostinger (must survive redeploys; verify during Phase 1).

## 16. Placeholders and content the organizer supplies

Conference exact dates; committee names, photos, affiliations; keynote speakers; fee amounts; sponsor list; About/mission copy; CFP topic lists (builder drafts, organizer edits); EasyChair or CMT URL; Futuregen's PayPal Business credentials; Futuregen's legal name, address, and registration/tax IDs for receipts; Futuregen logo; domain name; contact email addresses; privacy policy and refund terms; confirmation of what the Messiah venue agreement allows the site to say about the venue; IEEE co-sponsorship status.
