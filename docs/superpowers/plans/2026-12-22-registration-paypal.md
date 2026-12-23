# Registration and PayPal Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Paid conference registration: a public fee table and form, server-verified PayPal checkout with webhook reconciliation, a bank-transfer path for payers in India, receipts, and admin screens for fees, registrations, accepted papers and visa letters.

**Architecture:** A pure `getPrice` in `src/lib/pricing.ts` is the only price source, for both the table and the server order amount. Registration logic lives in `src/lib/registration/service.ts`. It takes a `PayPalClient` argument, so DB tests inject a fake and the routes pass the real `fetch`-based client. Route handlers under `src/app/api/paypal/*` are thin wrappers. Admin screens follow the existing pattern: server actions, `requireRole("admin")`, `guardForm`, DataTable.

**Tech Stack:** Next.js 16.5 App Router (`cacheComponents`), React 19, Drizzle + MySQL 8, zod 4, Auth.js v5, Nodemailer, `@paypal/react-paypal-js` (new), Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-22-registration-paypal-design.md` (builds on `docs/superpowers/specs/2026-12-21-cyberpulse-website-design.md` §9–10).

## Global Constraints

- AGENTS.md: read the relevant guide in `node_modules/next/dist/docs/` before using a Next API (route handlers, `connection`/`io`, `searchParams`, `notFound`, caching).
- All money is **integer cents, USD**. Never floats. PayPal amounts are strings such as `"550.00"`: convert with string parsing, not `parseFloat`.
- The server **never** trusts a client-sent price, total or paper count. It recomputes with `getPrice` from validated input and DB rows.
- A registration becomes `paid` only after the server confirms a PayPal capture: status `COMPLETED`, amount equal to the stored `amountCents`, currency `USD`, and `custom_id` equal to the registration id.
- Every admin action and route touching registrations, payments, papers, visa data or fees calls `requireRole("admin")` first. Editors never see that data.
- Secrets exist only in env vars: `PAYPAL_CLIENT_SECRET` is never committed, logged or returned.
- Datetimes are stored in UTC. Admin `datetime-local` inputs are New York wall time, converted with `nyWallToUtc` / `utcToNyWall` (`src/lib/time.ts`).
- Copy: the payee is "Futuregen Research Foundation". Messiah University is named only as the venue. The text "hosted by Messiah" must never appear.
- Fee defaults, in cents: academic_ieee 65000/75000, academic 75000/85000, industry_ieee 109900/119900, industry 119500/129500, student 45000/55000, listener 35000/45000 (early/regular). Virtual discount 20000. Extra paper 20000. Extra page 10000, at most 2 per paper.
- Default dates, New York wall time: Early Bird ends `2027-05-31T23:59`, opens `2027-04-15T00:00`, closes `2027-07-01T23:59`. Each end minute is **inclusive**: a time is inside the window while `now < end + 60 000 ms`.
- The registration number is `CP` + two-digit edition + `-` + the id padded to 4 digits, for example `CP27-0001`.
- A paper counts as **covered** when it is linked to a registration whose status is `paid`, `paid_offline` or `partially_refunded`.
- Form pattern: `useActionState` + onSubmit with `preventDefault` and `startTransition(() => action(formData))`. Cached public reads use `"use cache"` + `cacheTag`. Saves call `revalidatePublic(tag)`.
- Commit trailer: `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Work on branch `registration`. Never push.
- Each new table is added to `TABLES` in `tests/db/helpers.ts`. Migrate the test DB after `db:generate` (see `docs/deploy-hostinger.md` §6).

## Review Focus

1. **The browser closes after PayPal approval but before capture.** The webhook `PAYMENT.CAPTURE.COMPLETED` marks the registration paid exactly once, and only one receipt is sent, whichever arrives first: the capture route or the webhook. (Task 7 tests.)
2. **Two registrants claim the same paper and both pay.** Both end up `paid`. The later one gets `reviewNote` naming the paper and the other reg number. (Task 6 test.)
3. **An admin changes a price while an order is pending.** Capture verifies against the stored `amountCents`, not today's price. (Task 6 test.)
4. **The Early Bird boundary minute, during US daylight time.** `2027-06-01T03:59:30Z` is early, and `2027-06-01T04:00:00Z` is regular. (Task 2 test.)
5. **A real CMT export:** a BOM, quoted commas and newlines, CRLF, header case and duplicate rows. Re-importing updates titles and keeps coverage links. (Task 4 tests.)

---

### Task 1: Schema, migration and seed

**Files:**
- Modify: `src/db/schema.ts`, `src/db/seed.ts`, `tests/db/helpers.ts`, `.env.example`
- Create: migration via `npm run db:generate` (`src/db/migrations/0004_*.sql`)
- Test: `tests/db/registration-schema.test.ts`

**Interfaces:**
- Produces tables and types, all with `edition()` where noted:
  - `registrationPrices` (`registration_prices`): edition, `category` enum(CATEGORIES), `period` enum("early","regular"), `amountCents` int. PK (edition, category, period).
  - `registrationConfig` (`registration_config`): `edition` int PK, `virtualDiscountCents`, `extraPaperFeeCents`, `extraPageFeeCents` int; `earlyBirdEndsAt`, `opensAt`, `closesAt` datetime not null; `inPersonClosed`, `registrationClosed` boolean default false.
  - `papers`: id serial, edition, `paperId` varchar(40), `title` varchar(500), `authors` text, `authorEmails` text, `track` varchar(255) null. Unique (edition, paperId).
  - `registrations`:
    - identity: id serial, edition, `regNo` varchar(20) unique;
    - `status` enum("pending","paid","paid_offline","partially_refunded","refunded","cancelled") default "pending";
    - `paymentMethod` enum("paypal","bank_transfer");
    - `category`, `mode` enum("in_person","virtual");
    - registrant: `fullName` (160), `email` (255), `affiliation` (255), `jobTitle`, `country` (120), `phone`, `ieeeMemberNo`, `studentInstitution`, `studentId`, `dietary`, `accessibility` (nullable varchar/text as fits), `needsVisa` bool;
    - price: `baseCents`, `discountCents`, `extraPapersCents`, `extraPagesCents`, `amountCents` int, `currency` varchar(3) default "USD";
    - PayPal: `paypalOrderId` varchar(64) unique null, `paypalCaptureId` varchar(64) null, `payerEmail` null, `paidAt` datetime null;
    - refunds: `refundedCents` int default 0, `refundedAt` null;
    - `reviewNote` varchar(500) null, `accessTokenHash` char(64) not null, `createdAt` timestamp.
  - `registrationPapers` (`registration_papers`): `registrationId`, `paperRowId` (→ papers.id), `extraPages` int default 0. PK (registrationId, paperRowId).
  - `visaRequests` (`visa_requests`): id, `registrationId` unique, `passportName`, `nationality`, `passportNumber`, `dateOfBirth` date (string mode), `paperRef` null, `embassy`, `status` enum("requested","letter_sent") default "requested", `createdAt`.
  - `paymentEvents` (`payment_events`): `eventId` varchar(64) PK, `eventType` varchar(80), `resourceId` varchar(64) null, `payload` text, `receivedAt` timestamp.
  - `settings` gains nullable `payeeLegalName` (255), `payeeAddress` text, `payeeTaxIds` (255), `bankTransferDetails` text.
  - Types exported: `Registration`, `Paper`, `RegistrationPaper`, `VisaRequest`, `RegistrationConfigRow`, `RegistrationPriceRow`.
- The `CATEGORIES` const lives in `src/lib/pricing.ts` (Task 2). In this task, create that file with only the constants (`CATEGORIES`, `MODES`, `PERIODS`, `DEFAULT_PRICES_CENTS`, `DEFAULT_FEES_CENTS`, `DEFAULT_DATES_NY`) so the schema and seed can import them.

- [ ] **Step 1:** Create branch `registration`.
- [ ] **Step 2: Write the failing test** `tests/db/registration-schema.test.ts`:
  - `seed()` inserts 12 price rows for edition 2027, and `academic_ieee/early` is 65000;
  - the config row has `virtualDiscountCents` 20000 and `earlyBirdEndsAt` equal to `2027-06-01T03:59:00.000Z`;
  - running `seed()` twice keeps 12 rows and keeps an edited price (update one to 70000, re-seed, still 70000);
  - inserting two `papers` with the same (edition, paperId) throws.
- [ ] **Step 3:** Run `npm run test:db -- registration-schema`. Expected: FAIL (tables missing).
- [ ] **Step 4:** Add the tables, `npm run db:generate`, migrate the dev and test DBs, extend the seed (insert-ignore semantics, as existing), and add the new tables to `TABLES`. In `.env.example`, add `PAYPAL_ENV=sandbox`, `PAYPAL_CLIENT_ID=`, `PAYPAL_CLIENT_SECRET=`, `PAYPAL_WEBHOOK_ID=`, `NEXT_PUBLIC_PAYPAL_CLIENT_ID=` with a one-line comment that the secret is typed in by the organizer and never committed.
- [ ] **Step 5:** Run `npm run test:db`. Expected: all pass.
- [ ] **Step 6:** Commit `feat(registration): schema, migration and fee seed`.

### Task 2: Pricing

**Files:**
- Modify: `src/lib/pricing.ts`
- Test: `tests/unit/pricing.test.ts`

**Interfaces:**
- Produces:
  ```ts
  type Category = (typeof CATEGORIES)[number]; // "academic_ieee"|"academic"|"industry_ieee"|"industry"|"student"|"listener"
  type Mode = "in_person" | "virtual"; type Period = "early" | "regular";
  const CATEGORY_LABELS: Record<Category, string>; // "Academician, IEEE member", "Academician, non-member", "Industry, IEEE member", "Industry, non-member", "Student", "Listener / Attendee"
  const MODE_LABELS: Record<Mode, string>; // "In person", "Virtual"
  type PricingConfig = { prices: Record<Category, Record<Period, number>>; virtualDiscountCents: number; extraPaperFeeCents: number; extraPageFeeCents: number; earlyBirdEndsAt: Date; opensAt: Date; closesAt: Date; inPersonClosed: boolean; registrationClosed: boolean };
  type PriceBreakdown = { period: Period; baseCents: number; discountCents: number; extraPapersCents: number; extraPagesCents: number; totalCents: number };
  function periodAt(now: Date, cfg: PricingConfig): Period;
  function registrationState(now: Date, cfg: PricingConfig): "not_open" | "open" | "closed";
  function getPrice(input: { category: Category; mode: Mode; now: Date; papers: { extraPages: number }[] }, cfg: PricingConfig): PriceBreakdown;
  function formatUsd(cents: number): string; // 109900 → "$1,099", 5050 → "$50.50"
  function acceptsPapers(category: Category): boolean; // false only for listener
  const MAX_EXTRA_PAGES = 2;
  ```
- Rules:
  - `discountCents` = `min(virtualDiscountCents, baseCents)` when the mode is virtual, otherwise 0.
  - `extraPapersCents` = `max(0, papers.length − 1) × fee`.
  - `extraPagesCents` = `Σ extraPages × fee`.
  - `getPrice` throws on papers for a listener, or on `extraPages` that is not an integer in 0..2.
  - `registrationState` is "closed" when `registrationClosed` is set or the time is past the closes minute, "not_open" before `opensAt`, otherwise "open".

- [ ] **Step 1: Write the failing tests:**
  - academic early in person = 75000;
  - industry_ieee regular virtual = 119900 − 20000 = 99900;
  - academic early virtual with 2 papers (extraPages 2 and 0) = 75000 − 20000 + 20000 + 20000 = 95000, matching the spec's example;
  - the discount never makes the base negative (cfg with virtualDiscountCents 999999 → total 0 plus extras);
  - `periodAt` is "early" at `2027-06-01T03:59:30Z` and "regular" at `2027-06-01T04:00:00Z`;
  - `registrationState` gives "not_open" at `2027-04-15T03:59:59Z`, "open" at `2027-04-15T04:00:00Z`, "closed" at `2027-07-02T04:00:00Z`, and "closed" whenever `registrationClosed` is set;
  - listener with papers throws; extraPages 3 throws;
  - `formatUsd(109900)` is "$1,099".
- [ ] **Step 2:** Run `npm test -- pricing`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm test -- pricing`. Expected: PASS.
- [ ] **Step 5:** Commit `feat(registration): pricing rules`.

### Task 3: Fees and payee settings in Admin → Settings

**Files:**
- Create: `src/db/queries/pricing.ts`, `src/app/admin/(protected)/settings/PricingForm.tsx`, `src/app/admin/(protected)/settings/pricing-actions.ts`
- Modify: `src/app/admin/(protected)/settings/page.tsx`, `SettingsForm.tsx`, `actions.ts`, `src/lib/validation.ts`, `src/lib/revalidate.ts` (add `"pricing"`), `src/db/queries/settings.ts` (FALLBACK gains the 4 new null fields)
- Test: `tests/db/pricing-settings.test.ts`, `tests/unit/pricing-form.test.tsx`

**Interfaces:**
- Produces:
  - `getPricingConfig(): Promise<PricingConfig>`: cached, tag "pricing". It falls back to the defaults with `cacheLife("minutes")` when there is no row.
  - `getPricingConfigUncached(): Promise<PricingConfig>`.
  - `pricingSchema`: the 12 prices and 3 fees as whole dollars, 0–100000, integers. The 3 dates are ISO strings. Rules: `opensAt < closesAt`; `earlyBirdEndsAt` between them. Error messages: "Enter a whole dollar amount", "Registration must open before it closes", "Early Bird must end between opening and closing".
  - `savePricing(prev, formData)`: `requireRole("admin")` then `revalidatePublic("pricing")`. Dollars are stored ×100.
  - The settings schema and form gain `payeeLegalName`, `payeeAddress`, `payeeTaxIds`, `bankTransferDetails` (all optional, trimmed, empty → null).
- UI: on the Settings page, a second section `<section aria-labelledby="registration-fees">` headed "Registration fees". It holds a table of 6 categories × "Early Bird (USD)" / "Regular (USD)" number inputs, labelled as in "Academician, IEEE member: Early Bird". Below that are "Virtual discount (USD)", "Extra paper fee (USD)", "Extra page fee (USD, per page)", three datetime-local inputs ("Registration opens (US Eastern time)", "Early Bird ends (US Eastern time)", "Registration closes (US Eastern time)"), and two checkboxes ("Close in-person registration", "Close all registration"). A save button "Save fees" shows the toast "Fees saved". Payee and bank fields go in the existing settings form, under a heading "Receipts and bank transfer".

- [ ] **Step 1: Write the failing DB tests:**
  - an admin saves academic early $700, and `getPricingConfigUncached().prices.academic.early` becomes 70000;
  - an editor gets the form error "You don't have permission to do that.";
  - closes before opens returns the error under `closesAt`;
  - $12.5 returns "Enter a whole dollar amount";
  - payee fields save and read back.
- [ ] **Step 2: Write the failing unit test:** the PricingForm renders 12 labelled inputs pre-filled with dollars (650 for "Academician, IEEE member: Early Bird") and the two checkboxes.
- [ ] **Step 3:** Run both. Expected: FAIL.
- [ ] **Step 4:** Implement.
- [ ] **Step 5:** Run `npm test && npm run test:db`. Expected: PASS.
- [ ] **Step 6:** Commit `feat(admin): edit registration fees and payee details in Settings`.

### Task 4: CSV and accepted papers admin

**Files:**
- Create: `src/lib/csv.ts`, `src/db/queries/papers.ts`, `src/app/admin/(protected)/papers/{page.tsx,actions.ts,ImportForm.tsx,PaperForm.tsx}`, `src/app/admin/(protected)/papers/export/route.ts`
- Modify: `src/components/admin/AdminNav.tsx` (adminOnly items, in this order after Messages: "Registrations" `/admin/registrations`, "Papers" `/admin/papers`, "Visa letters" `/admin/visa`. Registrations and Visa pages come in later tasks; until then the links 404, which is acceptable inside the branch)
- Test: `tests/unit/csv.test.ts`, `tests/db/papers.test.ts`

**Interfaces:**
- Produces:
  - `parseCsv(text: string): string[][]`: RFC 4180, strips the BOM, handles CRLF and quoted commas, quotes and newlines.
  - `toCsv(rows: (string | number | null)[][]): string`: CRLF line endings. Any cell starting with `= + - @` or a tab is prefixed with `'`.
  - `mapCmtRows(rows: string[][]): { papers: PaperInput[]; skipped: { line: number; reason: string }[] }`. Headers are matched case-insensitively and trimmed:
    - paperId: "paper id" | "id";
    - title: "paper title" | "title";
    - authors: "authors" | "author names";
    - authorEmails: "author emails" | "emails";
    - track: "track name" | "track" | "primary subject area".
    Missing paper id or title columns → throws `"The file needs Paper ID and Title columns"`. A row with an empty id or title is skipped ("Missing paper ID" / "Missing title"). A repeated id keeps the last row.
  - `importPapers(prev, formData)` (file field `file`, .csv ≤ 2 MB). It upserts by (edition, paperId) and returns `{ ok: true, inserted, updated, skipped }`.
  - `savePaper(id | null, prev, formData)` and `deletePaper(id)`. Deleting is refused with "This paper is linked to a registration" when links exist.
  - `listPapersWithCoverage(filter?: { notCovered?: boolean }): Promise<(Paper & { coveredBy: string | null })[]>`, where `coveredBy` is a regNo.
  - `findPapersByIds(edition, paperIds: string[]): Promise<Paper[]>` and `coveringRegistration(paperRowId, excludeRegistrationId?): Promise<string | null>` (regNo).
  - The export route GET returns CSV with columns `Paper ID, Title, Authors, Author emails, Track, Covered by`. It requires admin: 403 otherwise, using `getCurrentUser`. The `?notCovered=1` query is honoured.
- Page `/admin/papers`: an import form ("CSV file from CMT", button "Import papers", toast "Imported N new, updated M" plus a list of skipped lines), a "Not covered only" filter link, a DataTable (Paper ID, Title, Track, Covered by), an "Add a paper" form, and an "Export CSV" link.

- [ ] **Step 1: Write the failing unit tests:**
  - parseCsv on `"\uFEFFPaper ID,Title\r\n1,\"Attacks, \"\"quoted\"\"\nline\"\r\n"` gives `[["Paper ID","Title"],["1","Attacks, \"quoted\"\nline"]]`;
  - toCsv escapes `=SUM(A1)` as `'=SUM(A1)` and quotes commas;
  - mapCmtRows with headers `PAPER ID, Paper Title, Authors, Track Name`, a duplicate id and a blank title gives 1 paper (the last duplicate) and 1 skipped "Missing title";
  - missing Title column throws.
- [ ] **Step 2: Write the failing DB tests:**
  - importing twice updates the title and reports `updated: 1`;
  - `listPapersWithCoverage({ notCovered: true })` excludes a paper linked to a `paid` registration and includes one linked to a `refunded` registration;
  - an editor calling `importPapers` gets the permission error;
  - deletePaper on a linked paper is refused.
- [ ] **Step 3:** Run them. Expected: FAIL.
- [ ] **Step 4:** Implement.
- [ ] **Step 5:** Run `npm test && npm run test:db`. Expected: PASS.
- [ ] **Step 6:** Commit `feat(admin): accepted papers with CMT CSV import and export`.

### Task 5: PayPal client

**Files:**
- Create: `src/lib/paypal.ts`
- Test: `tests/unit/paypal.test.ts`

**Interfaces:**
- Produces:
  ```ts
  type CaptureResult = { status: string; captureId: string | null; amountCents: number | null; currency: string | null; customId: string | null; payerEmail: string | null };
  type PayPalClient = {
    createOrder(i: { amountCents: number; customId: string; invoiceId: string; description: string }): Promise<{ id: string }>;
    captureOrder(orderId: string): Promise<CaptureResult>;
    verifyWebhook(headers: Pick<Headers, "get">, rawBody: string): Promise<boolean>;
  };
  function paypalApiBase(env?: NodeJS.ProcessEnv): string; // PAYPAL_API_BASE, else live → https://api-m.paypal.com, else https://api-m.sandbox.paypal.com
  function paypalClient(env?: NodeJS.ProcessEnv, fetchImpl?: typeof fetch): PayPalClient;
  function centsToPaypal(cents: number): string; // 55000 → "550.00"
  function paypalToCents(value: string): number;  // "550.00" → 55000; "1099" → 109900; throws on "abc" or more than 2 decimals
  class PayPalError extends Error { status: number; issue?: string }
  ```
- Behaviour:
  - OAuth uses `POST /v1/oauth2/token` with client credentials. The token is cached in module scope until 60 s before `expires_in`.
  - `createOrder` sends `POST /v2/checkout/orders` with `intent: "CAPTURE"`, one purchase unit (`amount { currency_code: "USD", value }`, `custom_id`, `invoice_id`, `description`), and a `PayPal-Request-Id` header equal to `invoiceId`.
  - `captureOrder` sends `POST /v2/checkout/orders/{id}/capture`. On 422 with issue `ORDER_ALREADY_CAPTURED`, it calls `GET /v2/checkout/orders/{id}` and reads the capture from there. It reads `purchase_units[0].payments.captures[0]` and `payer.email_address`.
  - `verifyWebhook` sends `POST /v1/notifications/verify-webhook-signature` with the five `paypal-*` headers, `webhook_id` from `PAYPAL_WEBHOOK_ID`, and the parsed body. It returns `verification_status === "SUCCESS"`, and returns false when any header or the webhook id is missing.
  - Error messages and logs never include the secret or the Authorization header.

- [ ] **Step 1: Write the failing tests**, using a fake `fetchImpl` that records calls:
  - the base URL for live, sandbox and override;
  - two createOrder calls fetch one token;
  - the createOrder body has `value: "950.00"`;
  - a capture `COMPLETED` response maps to `{ status: "COMPLETED", amountCents: 95000, currency: "USD", customId: "7", captureId: "CAP1", payerEmail: "p@x.test" }`;
  - a 422 ORDER_ALREADY_CAPTURED falls back to GET;
  - verifyWebhook returns false without headers, and true on SUCCESS;
  - `paypalToCents("12.345")` throws;
  - a thrown PayPalError's message does not contain the secret string.
- [ ] **Step 2:** Run `npm test -- paypal`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm test -- paypal`. Expected: PASS.
- [ ] **Step 5:** Commit `feat(registration): PayPal REST client`.

### Task 6: Registration service (create, capture, offline)

**Files:**
- Create: `src/lib/registration/schema.ts`, `src/lib/registration/token.ts`, `src/lib/registration/service.ts`, `src/lib/registration/receipt.ts`, `src/db/queries/registrations.ts`
- Test: `tests/unit/registration-schema.test.ts`, `tests/unit/receipt.test.ts`, `tests/db/registration-service.test.ts`, `tests/db/fake-paypal.ts` (an in-memory `PayPalClient`)

**Interfaces:**
- Consumes: `getPrice`, `registrationState`, `getPricingConfigUncached`, `findPapersByIds`, `coveringRegistration`, `PayPalClient`, `sendMail`, `getSettingsStrict`.
- Produces:
  - `registrationSchema`, a zod object with these fields:
    - required: `fullName` 2–160, `email`, `affiliation` 2–255, `country` 2–120, `category`, `mode`;
    - optional: `jobTitle`, `phone`, `dietary` and `accessibility` (each ≤ 500, kept only when in person);
    - `ieeeMemberNo` (required for the `*_ieee` categories: "Enter your IEEE member number");
    - `studentInstitution` and `studentId` (required for student: "Enter your institution" / "Enter your student ID");
    - `papers`: `{ paperId: string 1–40, extraPages: 0|1|2 }[]`, max 10, ids unique ("Each paper can be added once"). It must be empty for a listener ("Listeners cannot add papers");
    - `needsVisa` boolean;
    - `consent` literal true ("Please accept the privacy policy and terms").
  - `type RegistrationInput = z.infer<typeof registrationSchema>`.
  - `newAccessToken(): { token: string; hash: string }` (32 random bytes, base64url; sha256 hex) and `tokenMatches(token: string, hash: string): boolean` (timing-safe).
  - `type Fail = { ok: false; errors?: Record<string, string[]>; message?: string }`.
  - `createRegistration(input: unknown, method: "paypal" | "bank_transfer", now?: Date): Promise<{ ok: true; registration: Registration; token: string } | Fail>`. It runs in this order:
    1. validate;
    2. `registrationState` must be "open", otherwise the message "Registration is not open";
    3. if in person and `inPersonClosed`: the error on `mode` "In-person registration is closed. Choose virtual.";
    4. papers must be found (error `papers.{i}`: "Paper {id} is not on the accepted list") and not covered (error `papers.{i}`: "Paper {id} is already covered by registration {regNo}");
    5. `getPrice`;
    6. insert as pending inside a transaction, then set `regNo` from the id;
    7. insert the `registrationPapers` links.
  - `startPaypalCheckout(input, paypal, now?) → { ok: true; orderId; regNo; token } | Fail`. It creates the registration, then the order (`customId` = String(id), `invoiceId` = regNo, description "CyberPulse 2027 registration {regNo}"), and stores `paypalOrderId`. If PayPal throws: the registration is set to `cancelled` with reviewNote "PayPal order could not be created", and the message is "PayPal is not responding. Please try again in a few minutes."
  - `completePaypalCheckout(orderId, paypal, now?) → { ok: true; regNo } | Fail`:
    - unknown order → message "We could not find this registration.";
    - already paid → ok (idempotent, no second email);
    - otherwise it captures and checks the four conditions in Global Constraints;
    - on a mismatch with status COMPLETED: it stays pending with reviewNote `"Payment check failed: captured {amount} {currency}, expected {formatUsd}"` and returns the message "We received your payment but could not confirm it automatically. We will email you within 2 working days. Your reference is {regNo}.";
    - on a non-COMPLETED status: the message "The payment was not completed. You have not been charged.".
  - `markPaid(registrationId, p: { captureId: string | null; payerEmail: string | null; method: "paypal" | "offline" }, now?)`. This is internal, but the Task 7 webhook uses it. A conditional `UPDATE … WHERE status = 'pending'` makes it run once: it returns false if no row changed, and only the winner sends emails. For each paper, if `coveringRegistration(paperRowId, id)` returns a regNo, it appends to reviewNote "Duplicate paper {paperId}: also covered by {regNo}". It sends the receipt to the registrant, and a notification "New registration {regNo}: {name}, {category label}, {formatUsd}" to `ORGANIZER_NOTIFY_EMAIL` when that is set.
  - `markPaidOffline(id)`: admin only (`requireRole("admin")`); pending → paid_offline, through `markPaid` with method offline.
  - `cancelRegistration(id)`: admin only; pending → cancelled.
  - `recordManualRefund(id, cents)`: admin only; only for `paid_offline`; sets `refundedCents` and status as in the webhook rule.
  - `getRegistrationForToken(regNo, token): Promise<(Registration & { papers: (Paper & { extraPages: number })[] }) | null>`.
  - `renderReceipt(reg, papers, settings): Mail` (without `to`) and `renderBankInstructions(reg, papers, settings): Mail`. The text shows:
    - the reg number, name, category label, mode label, and each paper id and title;
    - line items (base, "Virtual discount", "Extra papers", "Extra pages") and the total;
    - the date paid in New York time and the PayPal transaction id, or "Bank transfer";
    - the payee `payeeLegalName ?? "Futuregen Research Foundation"`, address and tax ids;
    - "Venue: Messiah University, Mechanicsburg, PA";
    - the contact email.
    The bank instructions show the amount, "Quote {regNo} as the payment reference", and `bankTransferDetails`. When that is null, they say "Bank details will be emailed to you by the organizers."

- [ ] **Step 1: Write the failing unit tests:**
  - the schema rejects a listener with papers, an IEEE category without a member number, a student without an id, and duplicate paper ids;
  - it drops dietary for virtual;
  - renderReceipt includes "CP27-0001", "$950", "Futuregen Research Foundation" and "Venue: Messiah University", and does not match `/hosted by messiah/i`;
  - bank instructions fall back to the "will be emailed" sentence.
- [ ] **Step 2: Write the failing DB tests**, using the fake PayPal and `now` inside the open window:
  - happy path: start → orderId stored, regNo `CP27-0001`, amount 95000 for the spec's example → complete → status paid, captureId stored, one receipt mail logged (spy on `sendMail` via `vi.mock("@/lib/email")`);
  - completing twice sends one mail;
  - a price change after start, then complete → still paid at the stored 95000 (Review Focus 3);
  - the fake capture returns 90000 → still pending with reviewNote starting "Payment check failed";
  - two registrations claim paper P1 while both pending, and both complete → both paid, and the second has reviewNote "Duplicate paper P1: also covered by CP27-0001" (Review Focus 2);
  - a third registration for P1 after one is paid → error on `papers.0`;
  - unknown paper → error; in person while `inPersonClosed` → error on `mode`; before `opensAt` → "Registration is not open";
  - PayPal createOrder throws → registration cancelled and the friendly message;
  - `getRegistrationForToken` returns null for a wrong token;
  - an editor calling `markPaidOffline` throws AuthGuardError;
  - `markPaidOffline` sends the receipt.
- [ ] **Step 3:** Run them. Expected: FAIL.
- [ ] **Step 4:** Implement.
- [ ] **Step 5:** Run `npm test && npm run test:db`. Expected: PASS.
- [ ] **Step 6:** Commit `feat(registration): server-verified registration and capture`.

### Task 7: PayPal routes and webhook

**Files:**
- Create: `src/app/api/paypal/create-order/route.ts`, `src/app/api/paypal/capture-order/route.ts`, `src/app/api/paypal/webhook/route.ts`, `src/lib/registration/webhook.ts`
- Test: `tests/db/paypal-webhook.test.ts`, `tests/db/paypal-routes.test.ts`

**Interfaces:**
- Consumes: Task 6 service, `paypalClient`, `rateLimit`, `clientIp`.
- Produces:
  - `applyWebhookEvent(event: { id: string; event_type: string; resource: any }, now?): Promise<"duplicate" | "ignored" | "applied">`:
    1. It inserts a `payment_events` row first; a duplicate key returns "duplicate".
    2. `PAYMENT.CAPTURE.COMPLETED`: it finds the registration by `resource.custom_id`, else by `resource.supplementary_data.related_ids.order_id`. If the registration is pending and `paypalToCents(resource.amount.value)` equals amountCents with currency USD, it calls `markPaid`. If the amounts differ, it sets reviewNote as in Task 6.
    3. `PAYMENT.CAPTURE.REFUNDED`: the capture id comes from `resource.links` with rel "up" (`…/captures/{id}`). The refunded total is `resource.seller_payable_breakdown.total_refunded_amount.value` if present, else the previous total plus `resource.amount.value`. The status becomes `refunded` when refundedCents ≥ amountCents, otherwise `partially_refunded`. It also sets `refundedAt`.
    4. `PAYMENT.CAPTURE.DENIED`: a pending registration gets reviewNote "PayPal denied the payment".
    5. Anything else returns "ignored".
  - The `create-order` POST reads the JSON body (the registration fields). Rate limit `register:{ip}`, 10 per 10 min, gives 429 `{ message: "Too many attempts. Please try again in a few minutes." }`. If the honeypot `company_website` is non-empty → 400 `{ message: "Registration could not be submitted." }`. Then `startPaypalCheckout`: 200 `{ orderId, regNo, token }`, or 400 with the Fail body.
  - The `capture-order` POST takes `{ orderId }` → 200 `{ regNo }` / 400 Fail.
  - The `webhook` POST reads the raw text. If `verifyWebhook` is false → 400. Otherwise it returns 200 `{ ok: true }` with `applyWebhookEvent`. A thrown error → 500, so PayPal retries.
  - All three are dynamic: no caching; check the route handler docs.

- [ ] **Step 1: Write the failing DB tests:**
  - webhook COMPLETED for a pending registration whose browser never captured → paid, one mail (Review Focus 1);
  - the same event id again → "duplicate", no second mail;
  - capture route, then webhook COMPLETED → still one mail;
  - REFUNDED partial 20000 of 95000 → partially_refunded, refundedCents 20000;
  - a second refund with total 95000 → refunded;
  - routes, called through their exported `POST` with a `Request`, and with `paypalClient` mocked through `vi.mock("@/lib/paypal")` to the fake: create-order returns 400 with field errors for an empty body, and 200 with an orderId for a valid body; the 11th call from the same `x-forwarded-for` gets 429; webhook with verify false gets 400.
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm run test:db && npm test`. Expected: PASS.
- [ ] **Step 5:** Commit `feat(registration): PayPal order, capture and webhook routes`.

### Task 8: Public registration page, form and confirmation

**Files:**
- Modify: `src/app/(public)/registration/page.tsx`
- Create:
  - `src/components/site/FeeTable.tsx`;
  - `src/app/(public)/registration/RegistrationForm.tsx` (client);
  - `src/app/(public)/registration/PayPalCheckout.tsx` (client);
  - `src/app/(public)/registration/actions.ts` (`lookupPaper`, `registerByBankTransfer`);
  - `src/app/(public)/registration/confirmation/[regNo]/page.tsx`.
- Install: `@paypal/react-paypal-js`.
- Test: `tests/unit/fee-table.test.tsx`, `tests/unit/registration-form.test.tsx`, `tests/db/registration-actions.test.ts`

**Interfaces:**
- Consumes: `getPricingConfig`, `getPrice`, `registrationState`, `CATEGORY_LABELS`, `formatUsd`, Task 6 service.
- Produces:
  - `FeeTable({ config, now })`: a table with caption "Registration fees (USD)". Its columns are Category / "Early Bird (until {May 31, 2027})" / "Regular". The "Early Bird" column is marked current while in period. Below it, a note gives the virtual discount ("Virtual attendance: {formatUsd} less than in person"), the extra paper fee and the extra page fee ("per page, up to 2 pages per paper").
  - `lookupPaper(paperId: string): Promise<{ ok: true; title: string } | { ok: false; message: string }>`. It is rate limited, `paper:{ip}` 30 per 10 min, and uses the same messages as Task 6.
  - `registerByBankTransfer(input: RegistrationInput & { company_website?: string }) → { ok: true; regNo; token } | Fail`. It applies the same rate limit as create-order, sends `renderBankInstructions` to the registrant, and notifies the organizer "New bank-transfer registration {regNo} (unpaid)".
- The page uses PageShell as now, title "Registration", crumb "registration". Read the clock at request time, as `HomeDates` does in `src/app/(public)/page.tsx`. The page shows the FeeTable in every state, then:
  - not_open: "Registration opens {formatted opensAt in New York}." with a link to the Call for Papers;
  - open: the RegistrationForm;
  - closed: "Registration is closed. Contact us at {contactEmail}."
- RegistrationForm:
  - **Fields** and labels:
    - "Full name", "Email", "Affiliation / organization", "Job title (optional)", "Country", "Phone (optional)";
    - a "Registration category" radio group with CATEGORY_LABELS;
    - an "Attendance" radio with "In person (Mechanicsburg, PA)" and "Virtual". In person is disabled with the hint "In-person places are full" when `inPersonClosed`;
    - conditional "IEEE member number", "Institution" and "Student ID";
    - a "Papers" fieldset (hidden for a listener): "Add a paper" adds rows with "Paper ID", "Extra pages" select 0/1/2 and a Remove button. Blurring Paper ID calls `lookupPaper` and shows the title or the error;
    - "Dietary needs (optional)" and "Accessibility needs (optional)", only in person;
    - "I will need a visa invitation letter";
    - consent "I accept the privacy policy and terms" with links;
    - a hidden honeypot `company_website`.
  - **Price summary:** `aria-live="polite"`, using `getPrice` with the client clock for display only.
  - **Payment:** when `NEXT_PUBLIC_PAYPAL_CLIENT_ID` is set, PayPalCheckout renders the PayPal buttons. `createOrder` POSTs the form JSON to `/api/paypal/create-order`; on 400 it shows the errors in the form and throws to stop PayPal. `onApprove` POSTs to capture-order, then calls `router.push("/registration/confirmation/{regNo}?t={token}")`. When the id is not set, the hint "Online payment is not available yet." appears instead.
  - **Bank transfer:** a separate button "Paying from India? Register and pay by bank transfer" calls `registerByBankTransfer` and navigates the same way.
- Confirmation page:
  - `searchParams.t` must match through `getRegistrationForToken`, otherwise `notFound()`. Set `robots: noindex`.
  - Paid / paid_offline: the heading "You're registered" and the receipt lines from `renderReceipt`'s data. If `needsVisa`, the link "Request your visa invitation letter" goes to `/registration/visa/{regNo}?t=…`.
  - Pending bank transfer: the heading "Registration saved, payment pending" and the bank instructions.
  - Pending PayPal: "We are confirming your payment."

- [ ] **Step 1: Write the failing unit tests:**
  - FeeTable shows "$650" and "$1,295" and the virtual note "$200 less";
  - RegistrationForm hides Papers for "Listener / Attendee" and shows "IEEE member number" for "Academician, IEEE member";
  - the summary reads "$950" after choosing Academician non-member, Virtual, two papers with 2 and 0 extra pages (with `now` in Early Bird and `lookupPaper` mocked);
  - with no PayPal client id, the "Online payment is not available yet." hint shows.
- [ ] **Step 2: Write the failing DB tests:**
  - `registerByBankTransfer` creates a pending bank_transfer registration and sends one mail containing "Quote CP27-0001";
  - `lookupPaper` returns the title for a known id.
- [ ] **Step 3:** Run them. Expected: FAIL.
- [ ] **Step 4:** Implement.
- [ ] **Step 5:** Run `npm test && npm run test:db && npm run build`. Expected: PASS; the build lists `/registration` and the confirmation route.
- [ ] **Step 6:** Commit `feat(site): registration page, form, PayPal and bank transfer`.

### Task 9: Admin registrations and dashboard

**Files:**
- Create: `src/app/admin/(protected)/registrations/{page.tsx,actions.ts,[id]/page.tsx,[id]/RegistrationEditForm.tsx,export/route.ts}`
- Modify: `src/db/queries/registrations.ts`, `src/components/admin/Dashboard.tsx`
- Test: `tests/db/registrations-admin.test.ts`, `tests/unit/dashboard.test.tsx` (extend it if it exists)

**Interfaces:**
- Produces:
  - `type RegistrationFilter = { q?: string; status?: Status; category?: Category; mode?: Mode; papers?: "yes" | "no"; visa?: "yes"; review?: "yes" }`;
  - `listRegistrations(f: RegistrationFilter)`: newest first. `q` matches regNo, name, email or affiliation (LIKE, with escaped wildcards);
  - `registrationStats(): Promise<{ byStatus: Record<Status, number>; byCategory: Record<Category, number>; byMode: Record<Mode, number>; revenueCents: number }>`. Revenue is Σ(amountCents − refundedCents) over paid, paid_offline, partially_refunded and refunded;
  - `updateRegistrationDetails(id, prev, formData)`: admin only. It edits the non-payment fields only (name, email, affiliation, job title, country, phone, ieeeMemberNo, student fields, dietary, accessibility, needsVisa) and a "Note" field (`reviewNote`, editable, empty → null);
  - the actions `markPaidOfflineAction(id)`, `cancelAction(id)` and `manualRefundAction(id, prev, formData)` (USD dollars field "Refund amount (USD)").
- The list page reads filters from `searchParams`. The form has selects for each filter and a search box ("Search name, email or reg number"). The DataTable columns are Reg no (a link to the detail page), Name, Category, Mode, Papers (count), Amount, Status, Paid. There is an "Export CSV" link with the same query string.
- The detail page shows all fields, the papers with titles and extra pages, the PayPal ids and the reviewNote in a warning box. Buttons depend on the status: "Mark paid (offline)" and "Cancel" when pending; "Record refund" when paid_offline. Each uses ConfirmDelete-style confirmation. The detail page also has the edit form.
- The export route GET requires admin (403 otherwise). Columns: Reg no, Status, Payment method, Category, Mode, Full name, Email, Affiliation, Country, IEEE member no, Institution, Student ID, Paper IDs (`; `-joined), Extra pages, Amount (USD), Refunded (USD), Paid at (New York), PayPal capture id, Needs visa, Note. It uses `toCsv`.
- Dashboard (admin only) adds the stat cards "Paid registrations" (paid + paid_offline + partially_refunded), "Pending payments" and "Revenue (net)" with formatUsd, linked to `/admin/registrations` with the right filter.

- [ ] **Step 1: Write the failing DB tests:**
  - filters by status, by papers=yes, and by `q` matching the email;
  - `q` of `%` does not match everything;
  - stats revenue = 95000 + 75000 − 20000 for a paid, a paid_offline and a partially refunded 20000 fixture;
  - an editor calling `updateRegistrationDetails` gets the permission error;
  - the edit cannot change `amountCents` (an extra form field is ignored);
  - the export route returns 403 for an editor, and for an admin a CSV whose header line begins `Reg no,Status,Payment method`.
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm test && npm run test:db`. Expected: PASS.
- [ ] **Step 5:** Commit `feat(admin): registrations list, detail, actions and CSV export`.

### Task 10: Visa letter requests

**Files:**
- Create:
  - `src/app/(public)/registration/visa/[regNo]/{page.tsx,VisaForm.tsx,actions.ts}`;
  - `src/app/admin/(protected)/visa/{page.tsx,actions.ts,export/route.ts}`;
  - `src/db/queries/visa.ts`.
- Modify: `src/lib/validation.ts` (`visaRequestSchema`)
- Test: `tests/db/visa.test.ts`

**Interfaces:**
- Produces:
  - `visaRequestSchema`: `passportName` 2–160, `nationality` 2–120, `passportNumber` 3–40, `dateOfBirth` (YYYY-MM-DD, in the past), `paperRef` optional ≤ 255, `embassy` 2–255 ("US embassy or consulate where you will apply").
  - `submitVisaRequest(regNo, token, prev, formData)`. It requires `getRegistrationForToken`; the status must be paid, paid_offline or partially_refunded ("Visa letters are available after payment"); `needsVisa` must be true. It upserts one request per registration and notifies the organizer "Visa letter request {regNo}".
  - `listVisaRequests()` joins the registration (regNo, name, email, country). `markLetterSent(id)` is admin only.
  - The export route columns are Reg no, Full name, Email, Passport name, Nationality, Passport number, Date of birth, Paper, Embassy, Status, Requested at. Admin only.
- The public page is 404 without a matching token and noindex. Its form labels match the schema, with the button "Send request" and the success text "Request received. We will email your letter."
- The admin page is a DataTable with a "Mark letter sent" button and an "Export CSV" link.

- [ ] **Step 1: Write the failing DB tests:**
  - the request is saved for a paid registration;
  - a pending registration is rejected;
  - a wrong token gives null and no row;
  - resubmitting updates rather than duplicating;
  - an editor calling `markLetterSent` throws;
  - export returns 403 for an editor.
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm test && npm run test:db`. Expected: PASS.
- [ ] **Step 5:** Commit `feat(registration): visa letter requests`.

### Task 11: End-to-end, fake PayPal and docs

**Files:**
- Create: `tests/e2e/fake-paypal-server.ts`, `tests/e2e/registration.spec.ts`, `tests/e2e/fixtures/cmt-papers.csv`, `docs/paypal-setup.md`
- Modify: `playwright.config.ts`, `tests/e2e/seed.ts`, `docs/deploy-hostinger.md` (env table), `src/components/admin/AdminNav.tsx` test if one exists

**Interfaces:**
- The fake server is a Node `http` server on port 3401. It implements:
  - `GET /health`;
  - `POST /v1/oauth2/token`;
  - `POST /v2/checkout/orders`, which stores the amount and custom_id under id `ORDER-{n}`;
  - `POST /v2/checkout/orders/{id}/capture`, which returns COMPLETED with the stored amount, custom_id, `CAP-{n}` and payer `buyer@example.test`;
  - `POST /v1/notifications/verify-webhook-signature`, which returns SUCCESS.
- `playwright.config.ts`: `webServer` becomes an array. The fake comes first (`tsx tests/e2e/fake-paypal-server.ts`, url `http://localhost:3401/health`). The app env adds `PAYPAL_API_BASE=http://localhost:3401`, `PAYPAL_CLIENT_ID=test`, `PAYPAL_CLIENT_SECRET=test`, `PAYPAL_WEBHOOK_ID=test`, and `NEXT_PUBLIC_PAYPAL_CLIENT_ID=` (empty, so the UI shows bank transfer only).
- The e2e seed sets `registration_config.opensAt` to `2026-01-01T00:00:00Z`, so registration is open during tests.

- [ ] **Step 1: Write the failing e2e tests** in `registration.spec.ts`:
  1. `/registration` shows the fee table with "$650" and "$1,295".
  2. An admin imports `cmt-papers.csv` (2 papers, BOM, a quoted comma in a title) on `/admin/papers` and sees "Imported 2 new".
  3. A visitor registers by bank transfer as Academician non-member, Virtual, with paper P101 and 2 extra pages. The title appears after blur, and the summary shows "$750". The e2e clock is real (before May 2027), so this is the Early Bird price: 75000 − 20000 + 20000 for the 2 extra pages. Submitting lands on the confirmation page "Registration saved, payment pending".
  4. The admin opens the registration, clicks "Mark paid (offline)", and the status shows "paid_offline". `/admin/papers` then shows P101 covered by that reg number.
  5. PayPal path through the API: `request.post("/api/paypal/create-order")` with a valid JSON body → `orderId`; `request.post("/api/paypal/capture-order")` → `regNo`; GET `/registration/confirmation/{regNo}?t={token}` shows "You're registered". The same URL with `t=wrong` returns 404.
  6. The admin's "Export CSV" on `/admin/registrations` downloads a file containing both reg numbers.
- [ ] **Step 2:** Run `npm run test:e2e -- registration`. Expected: FAIL.
- [ ] **Step 3:** Implement the fake, the config and the seed changes, and fix what the tests reveal.
- [ ] **Step 4:** Write `docs/paypal-setup.md` for the organizer, in plain steps:
  - create the REST app (sandbox, then live) on developer.paypal.com;
  - where to type the Client ID and Secret (`.env` locally, Hostinger environment variables on the server; never in chat or git);
  - add the webhook URL `https://<domain>/api/paypal/webhook` with the 3 events, then copy its id into `PAYPAL_WEBHOOK_ID`;
  - test with sandbox buyer accounts;
  - switch `PAYPAL_ENV=live`, then rebuild, because `NEXT_PUBLIC_PAYPAL_CLIENT_ID` is read at build time.
  Add the PayPal rows to the env table in `docs/deploy-hostinger.md` §4.
- [ ] **Step 5:** Run `npm test && npm run test:db && npm run typecheck && npm run lint && npm run test:e2e`. Expected: all pass.
- [ ] **Step 6:** Commit `test(e2e): registration flows with a fake PayPal; PayPal setup guide`.
