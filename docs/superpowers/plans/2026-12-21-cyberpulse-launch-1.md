# CyberPulse 2027: Launch 1 (Foundation + CFP Site + Admin) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship Launch 1 (target ~Jan 18, 2027): the public CFP-ready site (Home, About, CFP, Committees, Submission, Venue, Contact, plus "opening April 2027" states for Register/Program/Keynotes) and a protected `/admin` for settings, dates, committee, sponsors, users, and contact messages. It runs on Hostinger Business with MySQL.

**Architecture:** One Next.js App Router app (TypeScript). Public pages are server components reading MySQL through a small `src/db/queries/*` layer, cached and revalidated on demand when admins save. `/admin` is protected by Auth.js (credentials provider, JWT sessions, `admin`/`editor` roles). Admin mutations are server actions validated with zod. Uploads are stored in `UPLOAD_DIR` outside the build output and served by a route handler.

**Tech Stack:** Next.js (current stable, App Router) · TypeScript · Tailwind CSS · shadcn/ui · motion (Framer Motion) · Drizzle ORM + mysql2 · Auth.js v5 (`next-auth@5`) + bcryptjs · zod · Nodemailer · Vitest + Testing Library · Playwright.

**Spec:** `docs/superpowers/specs/2026-12-21-cyberpulse-website-design.md` (read §3, §6, §7, §8, §10, §12, §13, §14 before starting).

**Out of scope for this plan** (separate later plans): registration, pricing, PayPal, bank-transfer path, accepted papers, visa requests, keynote speakers admin, sessions/program (Plan 2: Launch 2); full SEO/JSON-LD/OG images/a11y audit/analytics (Plan 3: Polish). Tables for those are **not** created here; Plan 2 adds them by migration.

## Global Constraints

- Organizer: **Futuregen Research Foundation (India)**. Venue only: **Messiah University, Mechanicsburg, PA**. Never write "hosted by Messiah"; no Messiah logo or brand font. Header line: "Organized by Futuregen Research Foundation"; footer includes "Venue: Messiah University".
- IEEE text until approved: "IEEE technical co-sponsorship requested". No IEEE/Scopus logos (placeholders labeled as such).
- CPE wording: "eligible for self-reported CPE credits (e.g., ISC2)".
- Colors (Tailwind tokens): `navy #002856`, `navy-deep #001A3A`, `navy-700 #2E4B76`, `blue #1C8AC2`, `sky #75ADCF`, `gold #E5AE3A`, `purple #614495`, `teal #0B7367`, `gray #5B6770`, `paper #F4F6FB`, `ink #1A2437`. Gold is never used for small text on white.
- Fonts through `next/font/google`: headings **Space Grotesk**, body **Noto Sans**, technical accents **JetBrains Mono**.
- Hero = option A "Signal line" (animated SVG ECG wave), as in `.superpowers/brainstorm/7305-1797884341/content/design-system-v2.html`.
- All times stored in UTC, displayed in **America/New_York**. Every content table has `edition` (int, default from `ACTIVE_EDITION` setting, `2027`).
- Roles: `admin` (everything) and `editor` (content only: dates, committee, sponsors). Settings, users, and contact messages are `admin` only.
- Uploads: JPG/PNG/WebP only, ≤ 2 MB, alt text required, stored under `process.env.UPLOAD_DIR`.
- Secrets only in env vars; `.env.example` lists every variable. Staging sets `SITE_NOINDEX=true`.
- `prefers-reduced-motion`: pulse line static, logo dot not animated; countdown still updates.
- Accessibility: WCAG 2.1 AA, skip link, visible focus, keyboard-operable menus and dialogs.

## Review Focus

1. **Settings not yet filled in** (fresh DB, conference start date null): Home must render with "July 2027 · Dates TBA" and hide the countdown, not crash. Test in Task 6 and Task 12.
2. **Countdown after the conference has started or ended:** shows "Happening now" or "Thank you for joining", never negative numbers. Test in Task 6.
3. **Editor trying admin-only actions** (calling the settings or users server action directly, not through the UI): must be rejected server-side. Test in Task 4 (`requireRole`) and Task 7/10.
4. **Oversized or wrong-type upload, or a path-traversal filename** (`../../etc/passwd.png`): rejected; stored names are generated, never user-supplied. Test in Task 8.
5. **Contact form spam or flood** (honeypot filled, more than 5 posts from one IP in 10 minutes): silently dropped or rate-limited with a friendly message, not stored, not emailed. Test in Task 11.

---

## File Structure

```
.env.example                      env var documentation
drizzle.config.ts
vitest.config.ts, vitest.setup.ts, playwright.config.ts
src/
  app/
    layout.tsx                    fonts, metadata base, <body>
    (public)/layout.tsx           Header + Footer + skip link
    (public)/page.tsx             Home
    (public)/{about,call-for-papers,committees,submission,venue,contact}/page.tsx
    (public)/{registration,program,keynotes}/page.tsx   "Opening April 2027"
    (public)/{privacy,terms}/page.tsx                   placeholders
    admin/layout.tsx              auth gate + admin nav
    admin/page.tsx                dashboard (counts + next deadline)
    admin/{settings,dates,committee,sponsors,users,messages}/page.tsx (+ actions.ts each)
    admin/login/page.tsx
    api/auth/[...nextauth]/route.ts
    uploads/[...path]/route.ts    serves UPLOAD_DIR files
    robots.ts, sitemap.ts
  auth.ts                         Auth.js config
  middleware.ts                   protects /admin/*
  components/ui/*                 shadcn
  components/site/{Header,MobileNav,Footer,Hero,PulseLine,Countdown,Pillars,LogoStrip,Timeline,CommitteeGrid,SponsorTiers,ComingSoon,ContactForm}.tsx
  components/admin/{AdminNav,DataTable,ImageField,ConfirmDelete}.tsx
  db/{index.ts,schema.ts}, db/migrations/*, db/seed.ts
  db/queries/{settings,dates,committee,sponsors,users,messages}.ts
  lib/{countdown.ts,timeline.ts,auth-guard.ts,uploads.ts,rate-limit.ts,email.ts,revalidate.ts,validation.ts,time.ts}
  content/{about,cfp,submission,venue}.tsx    long-form copy
tests/
  unit/*.test.ts(x)               Vitest (lib + components)
  db/*.test.ts                    Vitest against TEST_DATABASE_URL
  e2e/*.spec.ts                   Playwright
```

---

### Task 0: Workstation and accounts (no code)

- [ ] **Step 1:** Install Xcode Command Line Tools (`xcode-select --install`). Verify `git --version` prints a version.
- [ ] **Step 2:** Install and start a local MySQL 8 server (`brew install mysql && brew services start mysql`). Create the DBs `cyberpulse_dev` and `cyberpulse_test`. Verify `mysql -u root -e "show databases"` lists both.
- [ ] **Step 3:** The organizer buys the **Hostinger Business** plan on the new account plus the conference domain, creates two MySQL databases (prod, staging) and a mailbox `noreply@<domain>`, and gives the builder hPanel access. Record DB credentials in a password manager, not the repo.
- [ ] **Step 4:** `git init` in `/Users/prchristodoss/Desktop/Projects/Conference`. Add `.superpowers/` and `.env*` (except `.env.example`) to `.gitignore`. Create a private GitHub repo if Hostinger will deploy from GitHub. Commit `docs/`.

### Task 1: Scaffold, design tokens, test harness

**Files:** Create: Next.js scaffold, `tailwind` theme config (or `@theme` in `src/app/globals.css` for Tailwind v4), `src/app/layout.tsx`, `vitest.config.ts`, `vitest.setup.ts`, `playwright.config.ts`, `.env.example`, `tests/unit/tokens.test.ts`

**Interfaces:**
- Produces: Tailwind color utilities `bg-navy`, `text-sky`, `bg-gold`, … (names exactly as in Global Constraints); font CSS variables `--font-heading`, `--font-body`, `--font-mono` with utilities `font-heading`, `font-body`, `font-mono`; npm scripts `dev`, `build`, `start`, `test`, `test:db`, `test:e2e`, `db:generate`, `db:migrate`, `db:seed`, `lint`, `typecheck`.

- [ ] **Step 1:** `npx create-next-app@latest . --ts --tailwind --eslint --app --src-dir --import-alias "@/*"`, then `npx shadcn@latest init` and add `button sheet dialog input textarea label select table form sonner dropdown-menu badge card tabs`. Install `motion drizzle-orm mysql2 next-auth@beta bcryptjs zod nodemailer`, plus dev deps `drizzle-kit vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/user-event @testing-library/jest-dom @playwright/test tsx @types/nodemailer @types/bcryptjs`.
- [ ] **Step 2: Write the failing test** `tests/unit/tokens.test.ts`: read `src/app/globals.css` (or the Tailwind config) and assert it contains each hex from Global Constraints mapped to its token name (e.g. `expect(css).toMatch(/--color-navy:\s*#002856/i)`).
- [ ] **Step 3:** Run `npm test -- tokens`. Expected: FAIL.
- [ ] **Step 4:** Define the tokens and load the three fonts in `layout.tsx` (`Space_Grotesk`, `Noto_Sans`, `JetBrains_Mono`, `display: "swap"`, CSS variables above). Set `<html lang="en">`.
- [ ] **Step 5:** Run `npm test -- tokens && npm run build`. Expected: PASS, build succeeds.
- [ ] **Step 6:** Write `.env.example` with `DATABASE_URL`, `TEST_DATABASE_URL`, `AUTH_SECRET`, `AUTH_URL`, `UPLOAD_DIR`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, `ORGANIZER_NOTIFY_EMAIL`, `SITE_URL`, `SITE_NOINDEX`, `ACTIVE_EDITION=2027`. Commit: `chore: scaffold Next.js app with CyberPulse design tokens`.

### Task 2: Database schema, connection, seed

**Files:** Create: `drizzle.config.ts`, `src/db/index.ts`, `src/db/schema.ts`, `src/db/seed.ts`, `src/db/migrations/*`, `tests/db/helpers.ts`, `tests/db/schema.test.ts`

**Interfaces:**
- Produces: `db` (Drizzle MySQL instance) from `@/db`; tables:
  - `users(id serial, name varchar(120), email varchar(255) unique, passwordHash varchar(255), role enum('admin','editor'), createdAt)`
  - `settings(id int pk =1, edition int, conferenceStartsAt datetime null, conferenceEndsAt datetime null, locationLine varchar(255), submissionUrl varchar(500) null, contactEmail varchar(255), ieeeStatusText varchar(255), updatedAt)` (single row)
  - `importantDates(id, edition, label varchar(160), date date, extended boolean default false, sortOrder int)`
  - `committeeMembers(id, edition, group enum('general_chair','tpc_chair','organizing','advisory'), name, title, affiliation, country, photoPath varchar(255) null, photoAlt varchar(255) null, sortOrder)`
  - `sponsorTiers(id, edition, name enum('platinum','gold','silver'), benefits text, priceText varchar(120) null)`; `sponsors(id, edition, tier enum('platinum','gold','silver'), name, url varchar(500) null, logoPath, logoAlt, sortOrder)`
  - `contactMessages(id, name, email, subject varchar(200), message text, createdAt, readAt datetime null)`
- `tests/db/helpers.ts`: `resetDb(): Promise<void>` (truncates all tables in `TEST_DATABASE_URL`).
- `npm run db:seed` creates the settings row (defaults: `edition 2027`, `locationLine "Messiah University · Mechanicsburg, PA"`, `ieeeStatusText "IEEE technical co-sponsorship requested"`), the important dates from spec §11 (Paper submission Mar 15 2027; Acceptance notification Apr 30 2027; Visa letter requests May 15 2027; Camera-ready & author registration May 31 2027; Early Bird ends May 31 2027), and one admin user from env `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` (add both to `.env.example`). Running it twice is a no-op.

- [ ] **Step 1: Failing test** `tests/db/schema.test.ts`: after `resetDb()` and running seed against the test DB, `select * from settings` returns exactly 1 row with `edition === 2027`; `importantDates` has 5 rows; running seed a second time leaves counts unchanged; `users` has 1 row with `role === "admin"` and `passwordHash !== SEED_ADMIN_PASSWORD`.
- [ ] **Step 2:** Run `npm run test:db -- schema`. Expected: FAIL.
- [ ] **Step 3:** Implement the schema, `drizzle.config.ts` (dialect mysql, out `src/db/migrations`), and an idempotent seed (upsert by unique keys; bcrypt cost 12). Generate the migration (`npm run db:generate`) and apply it (`npm run db:migrate`) to both the dev and test DBs.
- [ ] **Step 4:** Run `npm run test:db -- schema`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(db): schema, migrations, idempotent seed`.

### Task 3: Hostinger deployment spike (de-risk hosting early)

**Files:** Create: `src/app/api/health/route.ts`, `docs/deploy-hostinger.md`, `tests/unit/health.test.ts`

**Interfaces:** Produces: `GET /api/health` → `200 {"ok":true,"db":true}` when `select 1` succeeds, `503 {"ok":false,"db":false}` otherwise.

- [ ] **Step 1: Failing test:** call the route's `GET` with `db.execute` mocked to resolve and expect status 200 and `{ ok: true, db: true }`; mocked to reject and expect 503.
- [ ] **Step 2:** Run `npm test -- health`, then implement, then re-run. Expected: FAIL, then PASS.
- [ ] **Step 3:** In hPanel, create a Node.js app for **staging** at `staging.<domain>` (deploy from GitHub or upload). Set the env vars, run migrations and seed against the staging DB, and set `UPLOAD_DIR` to a directory **outside** the app's deploy folder. Verify `curl https://staging.<domain>/api/health` returns `{"ok":true,"db":true}`.
- [ ] **Step 4:** Redeploy once and confirm a test file placed in `UPLOAD_DIR` survives the redeploy. Record the exact steps (build command, start command, Node version, env var screen, upload dir path, how to run migrations) in `docs/deploy-hostinger.md`. If uploads do not survive or Node memory blocks `next build`, stop and report to the organizer before continuing.
- [ ] **Step 5:** Commit: `chore: health check and Hostinger deploy runbook`.

### Task 4: Admin authentication and role guard

**Files:** Create: `src/auth.ts`, `src/app/api/auth/[...nextauth]/route.ts`, `src/middleware.ts`, `src/lib/auth-guard.ts`, `src/db/queries/users.ts`, `src/app/admin/login/page.tsx`, `src/app/admin/layout.tsx`, `src/components/admin/AdminNav.tsx`, `tests/unit/auth-guard.test.ts`, `tests/db/users.test.ts`

**Interfaces:**
- Consumes: `users` table, `db`.
- Produces:
  - `verifyCredentials(email: string, password: string): Promise<{ id: string; name: string; email: string; role: "admin" | "editor" } | null>` in `src/db/queries/users.ts` (case-insensitive email, bcrypt compare).
  - `auth()`, `signIn`, `signOut` exported from `src/auth.ts`; the JWT/session carries `user.role`.
  - `requireRole(...roles: Array<"admin" | "editor">): Promise<SessionUser>` in `src/lib/auth-guard.ts`. It throws `AuthError("UNAUTHENTICATED")` without a session and `AuthError("FORBIDDEN")` for the wrong role. **Every admin server action calls it first.**
  - `middleware.ts` redirects unauthenticated requests for `/admin/:path*` (except `/admin/login`) to `/admin/login?next=…`.
  - `AdminNav` hides Settings, Users, and Messages for editors.

- [ ] **Step 1: Failing tests:**
  - `tests/db/users.test.ts`: `verifyCredentials` returns the user for the right password, returns `null` for a wrong password and for an unknown email, and matches `ADMIN@X.ORG` against a stored `admin@x.org`.
  - `tests/unit/auth-guard.test.ts` (mock `auth()`): no session leads to rejection with `UNAUTHENTICATED`; an editor calling `requireRole("admin")` leads to rejection with `FORBIDDEN`; an editor calling `requireRole("admin","editor")` resolves to the user.
- [ ] **Step 2:** Run `npm test -- auth-guard && npm run test:db -- users`. Expected: FAIL.
- [ ] **Step 3:** Implement. Use the Credentials provider with JWT session strategy (credentials do not support DB sessions) and an 8-hour `maxAge`. The login page is a shadcn form with generic error text ("Email or password is incorrect").
- [ ] **Step 4:** Re-run both. Expected: PASS. Manually: `npm run dev`; visiting `/admin` redirects to login, and the seeded admin can sign in.
- [ ] **Step 5:** Commit: `feat(admin): Auth.js credentials login with admin/editor roles`.

### Task 5: Public layout: header, mobile nav, footer

**Files:** Create: `src/app/(public)/layout.tsx`, `src/components/site/{Header,MobileNav,Footer}.tsx`, `src/lib/nav.ts`, `tests/unit/header.test.tsx`

**Interfaces:** Produces `NAV_ITEMS` in `src/lib/nav.ts`:
`[{label:"About",href:"/about"},{label:"Call for Papers",href:"/call-for-papers"},{label:"Program",children:[{label:"Keynotes",href:"/keynotes"},{label:"Schedule",href:"/program"}]},{label:"Committees",href:"/committees"},{label:"Venue",href:"/venue"},{label:"Contact",href:"/contact"}]` and the CTA `{label:"Register",href:"/registration"}`.

- [ ] **Step 1: Failing test** `header.test.tsx`: Header renders a link for every `NAV_ITEMS` href; there is a "Register" link to `/registration`; it contains the text "Organized by Futuregen Research Foundation"; a "Skip to content" link targets `#main`. MobileNav: clicking the button labeled "Open menu" shows a dialog containing all nav links, and pressing Escape closes it. Footer contains "Venue: Messiah University" and does **not** match `/hosted by messiah/i`.
- [ ] **Step 2:** Run `npm test -- header`. Expected: FAIL.
- [ ] **Step 3:** Implement. Desktop nav at `lg` and up; below `lg`, a hamburger opens a shadcn `Sheet` (full height, 44px+ tap targets), and the gold "Register" button stays visible in the bar. Header is transparent over the navy hero and turns solid navy on scroll. The logo has a beating dot (CSS animation disabled under `prefers-reduced-motion`). The footer has quick links, the contact email from settings, the organizer line, the venue line, and the privacy/terms links.
- [ ] **Step 4:** Run `npm test -- header`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(site): header, mobile nav, footer`.

### Task 6: Hero with signal line and countdown

**Files:** Create: `src/lib/countdown.ts`, `src/lib/time.ts`, `src/components/site/{Hero,PulseLine,Countdown}.tsx`, `tests/unit/countdown.test.ts`, `tests/unit/hero.test.tsx`

**Interfaces:**
- Produces:
  - `getCountdown(startsAt: Date | null, endsAt: Date | null, now: Date): { state: "tba" } | { state: "upcoming"; days: number; hours: number; minutes: number; seconds: number } | { state: "live" } | { state: "ended" }`
  - `formatEventDate(d: Date): string` in `time.ts` (America/New_York, e.g. "July 14, 2027"); `formatDateRange(start: Date | null, end: Date | null): string` ("July 14–16, 2027", or "July 2027 · Dates TBA" when null).
  - `<Hero settings={Settings} />` (server); `<Countdown startsAt endsAt />` (client, ticks every 1s, `aria-live="off"`, with a visually hidden static sentence "Conference begins July 14, 2027").
- Hero copy: kicker `// {dateRange} · Messiah University · Mechanicsburg, PA · Hybrid`; H1 "Intelligent defense for connected systems." with "defense" in a sky-to-white gradient; subline "International Conference on Cybersecurity, AI, and Cyber-Physical Systems"; tagline "Where Intelligent Defense Meets Connected Systems"; CTAs "Submit Paper" (gold, → `/submission`) and "Register Now" (outline, → `/registration`).

- [ ] **Step 1: Failing tests** `countdown.test.ts`:
  - `getCountdown(null, null, now)` → `{state:"tba"}`
  - start `2027-07-14T13:00:00Z`, now `2027-07-13T12:59:59Z` → `{state:"upcoming", days:1, hours:0, minutes:0, seconds:1}`
  - now equal to start → `{state:"live"}`; now after end → `{state:"ended"}`; end null and now after start → `{state:"live"}`
  - `formatDateRange(null,null)` → `"July 2027 · Dates TBA"`
- [ ] **Step 2: Failing test** `hero.test.tsx`: with null dates, renders "July 2027 · Dates TBA" and no countdown digits. With dates set, renders 4 countdown units labeled days/hrs/min/sec. When `matchMedia('(prefers-reduced-motion: reduce)')` matches, the PulseLine path has no animation class.
- [ ] **Step 3:** Run `npm test -- countdown hero`. Expected: FAIL.
- [ ] **Step 4:** Implement. PulseLine is an inline SVG (`viewBox 0 0 1200 120`, `preserveAspectRatio none`) with the ECG path from the mockup, a gradient stroke from sky to blue, and a dash-offset draw animation (4s linear infinite). Live state shows "Happening now"; ended shows "Thank you for joining CyberPulse 2027". The background is a navy-deep to navy gradient with a radial blue glow.
- [ ] **Step 5:** Run `npm test -- countdown hero`. Expected: PASS.
- [ ] **Step 6:** Commit: `feat(site): hero with signal-line motif and countdown`.

### Task 7: Settings admin + revalidation helper

**Files:** Create: `src/db/queries/settings.ts`, `src/lib/revalidate.ts`, `src/lib/validation.ts`, `src/app/admin/settings/{page.tsx,actions.ts}`, `tests/db/settings.test.ts`

**Interfaces:**
- Produces:
  - `type Settings` (row shape); `getSettings(): Promise<Settings>`, cached with tag `"settings"`.
  - `settingsSchema` (zod) in `validation.ts`: `conferenceStartsAt`/`conferenceEndsAt` as optional ISO datetimes, where end ≥ start; `submissionUrl` an optional https URL; `contactEmail` an email; `locationLine` 1–255 chars; `ieeeStatusText` 1–255 chars.
  - `updateSettings(input: unknown): Promise<{ ok: true } | { ok: false; errors: Record<string, string[]> }>` (server action, `requireRole("admin")`).
  - `revalidatePublic(...tags: string[]): void` in `revalidate.ts`. It calls `revalidateTag` for each tag; **all later admin actions use it**. Tags: `settings`, `dates`, `committee`, `sponsors`.
- Admin form: datetime inputs entered and shown in America/New_York, stored as UTC.

- [ ] **Step 1: Failing test** `tests/db/settings.test.ts` (mock `requireRole` to return an admin, mock `revalidateTag`): valid input persists and `revalidateTag("settings")` is called. End before start returns `{ok:false}` with an error on `conferenceEndsAt`. `submissionUrl:"javascript:alert(1)"` is rejected. With `requireRole` mocked to throw `FORBIDDEN`, the action rejects and the DB is unchanged.
- [ ] **Step 2:** Run `npm run test:db -- settings`. Expected: FAIL.
- [ ] **Step 3:** Implement. The form shows inline field errors and a success toast.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(admin): settings editor with on-demand revalidation`.

### Task 8: Upload handling + image serving

**Files:** Create: `src/lib/uploads.ts`, `src/app/uploads/[...path]/route.ts`, `src/components/admin/ImageField.tsx`, `tests/unit/uploads.test.ts`

**Interfaces:**
- Produces:
  - `saveImage(file: File, folder: "committee" | "sponsors"): Promise<{ path: string }>`. It validates MIME **and** magic bytes (JPG/PNG/WebP) and size ≤ 2 MB, writes to `${UPLOAD_DIR}/${folder}/${randomUUID()}.${ext}`, and returns `"/uploads/{folder}/{uuid}.{ext}"`. It throws `UploadError("TOO_LARGE" | "BAD_TYPE")`.
  - `deleteImage(path: string): Promise<void>`. It ignores missing files and refuses paths outside `UPLOAD_DIR`.
  - The `GET /uploads/[...path]` handler resolves under `UPLOAD_DIR`, returns 404 for anything that escapes it or doesn't exist, and sets `Content-Type` plus `Cache-Control: public, max-age=31536000, immutable`.
  - `<ImageField name altName defaultPath />`: file input with preview, plus a **required** alt text input.

- [ ] **Step 1: Failing tests** `uploads.test.ts` (with `UPLOAD_DIR` set to a temp dir):
  - a 3 MB PNG → `TOO_LARGE`; a `.png` whose bytes are text → `BAD_TYPE`; a valid 10 KB PNG returns a path matching `/^\/uploads\/committee\/[0-9a-f-]{36}\.png$/` and the file exists.
  - the route GET for `/uploads/../../etc/passwd` → 404; for the saved file → 200 with `image/png`.
  - `deleteImage("/uploads/../secret")` does not touch files outside `UPLOAD_DIR`.
- [ ] **Step 2:** Run `npm test -- uploads`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `feat: safe image uploads served from UPLOAD_DIR`.

### Task 9: Important dates (admin CRUD + Home timeline)

**Files:** Create: `src/db/queries/dates.ts`, `src/lib/timeline.ts`, `src/app/admin/dates/{page.tsx,actions.ts}`, `src/components/admin/{DataTable,ConfirmDelete}.tsx`, `src/components/site/Timeline.tsx`, `tests/unit/timeline.test.ts`, `tests/db/dates.test.ts`

**Interfaces:**
- Produces:
  - `listDates(): Promise<ImportantDate[]>` (tag `dates`, ordered by `date`, then `sortOrder`).
  - `createDate | updateDate(id) | deleteDate(id)` server actions, `requireRole("admin","editor")`, zod (`label` 1–160, `date` ISO date, `extended` boolean), and `revalidatePublic("dates")`.
  - `getTimelineState(dates: ImportantDate[], today: string /* YYYY-MM-DD in America/New_York */): Array<ImportantDate & { status: "past" | "next" | "upcoming" }>`. Exactly one item is `next` (the first with `date >= today`), unless all are past.
  - `<Timeline items />`: horizontal at `md` and up, vertical below. Past items are dimmed. The `next` item is highlighted in gold with a pulse dot. `extended` shows an "Extended" badge.
  - `DataTable` and `ConfirmDelete` are generic and reused by Tasks 10 and 11.

- [ ] **Step 1: Failing tests:**
  - `timeline.test.ts`: dates `[2027-03-15, 2027-04-30, 2027-05-31]` with today `2027-04-01` → statuses `[past, next, upcoming]`. Today `2027-03-15` → the first is `next`. Today after all → all `past`, none `next`. Empty list → `[]`.
  - `dates.test.ts`: create, then list includes it; an editor role is allowed; an empty label is rejected; delete removes it; each mutation calls `revalidateTag("dates")`.
- [ ] **Step 2:** Run `npm test -- timeline && npm run test:db -- dates`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `feat: important dates admin and interactive timeline`.

### Task 10: Committee (admin CRUD + public page)

**Files:** Create: `src/db/queries/committee.ts`, `src/app/admin/committee/{page.tsx,actions.ts}`, `src/components/site/CommitteeGrid.tsx`, `src/app/(public)/committees/page.tsx`, `tests/db/committee.test.ts`, `tests/unit/committee-grid.test.tsx`

**Interfaces:**
- Consumes: `saveImage`, `deleteImage`, `ImageField`, `DataTable`, `ConfirmDelete`, `requireRole`, `revalidatePublic`.
- Produces: `listCommitteeByGroup(): Promise<Record<CommitteeGroup, CommitteeMember[]>>` (tag `committee`, ordered by `sortOrder`); server actions `createMember`, `updateMember`, `deleteMember` (which deletes the photo too), and `reorderMembers(group, orderedIds: number[])`, all `requireRole("admin","editor")`. A photo, if present, requires `photoAlt`.
- Page section order and headings: "General Chair", "Technical Program Chairs", "Organizing Committee", "International Advisory Board". Empty groups are hidden. If all are empty, show "Committee announcements coming soon." Cards show photo (or initials avatar), name, title, affiliation, and country.

- [ ] **Step 1: Failing tests:** DB: create with photo but no alt → error on `photoAlt`; `reorderMembers` persists the order; delete calls `deleteImage` with the stored path. Component: with only `advisory` members, only the "International Advisory Board" heading renders; with none, the "coming soon" text renders; a member without a photo shows initials.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. Reorder uses up and down buttons (keyboard accessible), not drag-only.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `feat: committee admin and public committees page`.

### Task 11: Sponsors + contact form + messages admin

**Files:** Create: `src/db/queries/{sponsors,messages}.ts`, `src/app/admin/{sponsors,messages}/{page.tsx,actions.ts}`, `src/components/site/{LogoStrip,SponsorTiers,ContactForm}.tsx`, `src/app/(public)/contact/{page.tsx,actions.ts}`, `src/lib/{rate-limit.ts,email.ts}`, `tests/unit/rate-limit.test.ts`, `tests/db/contact.test.ts`, `tests/db/sponsors.test.ts`

**Interfaces:**
- Produces:
  - Sponsors: `listSponsors()` / `listSponsorTiers()` (tag `sponsors`) and CRUD actions (`requireRole("admin","editor")`, logo via `saveImage(file,"sponsors")`, `logoAlt` required). `<LogoStrip sponsors indexingPlaceholders />` shows sponsor logos, plus labeled gray placeholder tiles "IEEE (co-sponsorship requested)" and "Indexing partner (TBA)". `<SponsorTiers tiers />` shows Platinum, Gold, Silver benefit cards with a "Become a sponsor" link to `#contact-form`.
  - `rateLimit(key: string, limit: number, windowMs: number, now?: number): { allowed: boolean; retryAfterMs: number }` (in-memory sliding window; single Node process).
  - `sendMail({ to, subject, text, html? }): Promise<void>` via Nodemailer SMTP env vars. In test or when `SMTP_HOST` is unset, it logs instead of sending.
  - `submitContact(formData: FormData): Promise<{ ok: true } | { ok: false; errors?: Record<string,string[]>; message?: string }>` (public server action). It uses zod (name 1–120, email, subject 1–200, message 10–5000). The honeypot field `company_website` must be empty (if filled, return `{ok:true}` without storing or sending). Rate limit: key = client IP from `x-forwarded-for`, 5 per 10 minutes. It stores the message and emails `ORGANIZER_NOTIFY_EMAIL`.
  - Messages admin (`requireRole("admin")`): list (newest first, unread bold), mark read, delete.

- [ ] **Step 1: Failing tests:**
  - `rate-limit.test.ts`: 5 calls are allowed, and the 6th within 10 min is not, with `retryAfterMs > 0`. After the window passes (inject `now`), it is allowed again. Different keys are independent.
  - `contact.test.ts`: valid input → 1 row stored and `sendMail` called once. Honeypot filled → `{ok:true}`, 0 rows, no mail. A 6th submission from the same IP → `{ok:false, message:"Too many messages. Please try again in a few minutes."}`, not stored. Invalid email → field error.
  - `sponsors.test.ts`: logo without alt is rejected; an editor may create; the mutation calls `revalidateTag("sponsors")`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. The contact page has the form (`id="contact-form"`), the organizing email from settings, and the sponsor tiers and current sponsors. Form errors are tied to fields with `aria-describedby` and announced through `aria-live="polite"`.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `feat: sponsors, contact form with spam protection, messages admin`.

### Task 12: Users admin + admin dashboard

**Files:** Create: `src/app/admin/users/{page.tsx,actions.ts}`, `src/app/admin/page.tsx`, extend `src/db/queries/users.ts`, `tests/db/users-admin.test.ts`

**Interfaces:**
- Produces (all `requireRole("admin")`): `createUser({name,email,role,password})` (password ≥ 12 chars, email unique → error "A user with this email already exists"), `updateUserRole(id, role)`, `resetPassword(id, newPassword)`, `deleteUser(id)`. The last two guards: an admin cannot delete or demote themselves, and the last remaining admin cannot be deleted or demoted (error "At least one admin is required").
- Dashboard: counts of committee members, sponsors, and unread messages; the next important date (via `getTimelineState`); a "Settings incomplete" warning if `conferenceStartsAt` is null or `submissionUrl` is null. Editors see only content counts.

- [ ] **Step 1: Failing tests:** duplicate email → error. A password of 8 chars → error. Demoting the only admin → "At least one admin is required". An admin deleting themselves → error. A stored hash ≠ plaintext. An editor calling `createUser` → `FORBIDDEN`.
- [ ] **Step 2:** Run `npm run test:db -- users-admin`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(admin): user management and dashboard`.

### Task 13: Content pages, Home composition, coming-soon pages, SEO basics

**Files:** Create: `src/content/{about,cfp,submission,venue}.tsx`, `src/components/site/{Pillars,ComingSoon}.tsx`, the public `page.tsx` files listed in File Structure, `src/app/{robots.ts,sitemap.ts}`, `tests/unit/robots.test.ts`, `tests/e2e/launch1.spec.ts`

**Interfaces:**
- Consumes: `getSettings`, `listDates`, `getTimelineState`, `listCommitteeByGroup`, `listSponsors`, `listSponsorTiers`, `Hero`, `Timeline`, `LogoStrip`, `SponsorTiers`, `ContactForm`.
- Content requirements (copy drafted by builder, marked `{/* ORGANIZER: review */}`):
  - **Home:** Hero; Pillars (three cards in this order: 01 Cybersecurity `blue`, 02 Applied & Trustworthy AI `purple`, 03 Cyber-Physical Systems `teal`, each with a bottom accent bar); a "Call for Papers is open" band with the submission deadline from dates; LogoStrip; Important Dates Timeline; a keynote teaser ("Keynote speakers announced April 2027"). The navy-to-blue 6px gradient divider sits between hero and body.
  - **About:** mission, scope, inaugural vision, organizer Futuregen Research Foundation (India), venue Messiah University, hybrid format.
  - **CFP:** four tracks with topic lists: *Applied & Trustworthy AI*, *Cloud & Network Security*, *Cyber-Physical Systems & IoT*, *Industry & Practice* (aimed at practitioners: case studies, lessons learned, tooling). IEEE conference template (Word/LaTeX links to IEEE's official template page); page limits placeholder; CPE wording exactly per Global Constraints; IEEE status from settings; key dates from DB; a "Submit Paper" button → `/submission`.
  - **Submission:** numbered steps; anonymization guidance for industry case studies (remove company names, customer identifiers, IPs/hostnames, internal tool names; obtain employer clearance); a template downloads section; a "Go to submission system" button using `settings.submissionUrl`, or a disabled button labeled "Submission system opens soon" when null.
  - **Venue:** Messiah University address and map embed placeholder; nearby hotels (placeholder list); airports MDT (Harrisburg International), PHL, BWI; Amtrak to Harrisburg; parking; a visa invitation letter section stating that requests open with registration in April 2027 and are due **May 15, 2027**, and that authors unsure of visa timing should consider presenting remotely.
  - **Registration / Program / Keynotes:** `<ComingSoon title="…" opens="April 2027" />` with a link to the CFP.
  - **Privacy / Terms:** placeholder pages marked for organizer content.
  - `robots.ts`: disallow all when `SITE_NOINDEX === "true"`; otherwise allow all except `/admin`. `sitemap.ts` lists every public route above.
  - Each page exports `metadata` with a unique title in the format `"{Page} · CyberPulse 2027"` and a description.

- [ ] **Step 1: Failing tests:**
  - `robots.test.ts`: `SITE_NOINDEX=true` → rules `{ userAgent: "*", disallow: "/" }`; unset → `disallow` includes `/admin`.
  - `tests/e2e/launch1.spec.ts` (Playwright against `npm run build && npm start` with the seeded test DB): every route in `sitemap()` returns 200 and has exactly one `h1`. On Home with seeded settings (null start date), "Dates TBA" is visible and no element matches `/NaN/`. On a 390×844 viewport, "Open menu" opens the nav and "Register" stays visible. `/admin` redirects to `/admin/login`. No page text matches `/hosted by messiah/i`.
- [ ] **Step 2:** Run `npm test -- robots && npm run test:e2e`. Expected: FAIL.
- [ ] **Step 3:** Implement the pages and copy.
- [ ] **Step 4:** Run `npm test && npm run test:db && npm run test:e2e && npm run typecheck && npm run lint`. Expected: all PASS.
- [ ] **Step 5:** Commit: `feat: Launch 1 content pages, home composition, robots and sitemap`.

### Task 14: Staging verification and Launch 1 to production

**Files:** Modify: `docs/deploy-hostinger.md` (add the production section and launch checklist)

- [ ] **Step 1:** Deploy to staging following `docs/deploy-hostinger.md`. Run migrations and seed. Verify that `/api/health` returns ok, `robots.txt` disallows all, an admin can log in, and an editor account cannot open Settings.
- [ ] **Step 2:** Organizer acceptance on staging: they add a committee member with a photo, an important date, and a sponsor, and change the conference dates. Each change appears on the public page within seconds without a redeploy. They submit the contact form and an email arrives at `ORGANIZER_NOTIFY_EMAIL`.
- [ ] **Step 3:** Run Lighthouse (mobile) on Home and CFP on staging. Expected: Performance ≥ 85, Accessibility ≥ 95 (Plan 3 raises the targets). Fix any failures before continuing.
- [ ] **Step 4:** Create the production Node app on the root domain with production env (`SITE_NOINDEX` unset, the production DB, its own `UPLOAD_DIR`). Run migrations and seed with the organizer's admin email. Verify health, HTTPS, `robots.txt` allows all except `/admin`, and `sitemap.xml` lists the routes.
- [ ] **Step 5:** Commit the runbook updates: `docs: production deploy and Launch 1 checklist`. Tag `launch-1`.
