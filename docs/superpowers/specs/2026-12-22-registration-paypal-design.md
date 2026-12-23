# CyberPulse 2027: registration and PayPal (Launch 2, part 1)

Status: approved by the organizer on 2026-12-22 (fee table and payment approach).
Builds on the main spec, `2026-12-21-cyberpulse-website-design.md` §9–10. That spec still holds except where this document changes it. Changes are marked **(changed)**.

## 1. Why

Paid registration is how authors get their papers into the proceedings and how attendees get a seat. The organizer wants every payment confirmed automatically and recorded against the right registration, with no hand-matching of PayPal emails. Registration opens around **April 15, 2027**. Building it now lets it be tested in PayPal's sandbox well before then.

## 2. Goals, non-goals, anti-goals

Goals:
- A public fee table and a registration form that compute the exact price on the server.
- PayPal checkout (Orders v2), confirmed on the server, plus a webhook that reconciles payments and refunds.
- A bank-transfer path for payers in India, which PayPal cannot take.
- A receipt email, and a confirmation page.
- Admin: registrations (search, filter, CSV export, mark paid offline or cancelled, record refunds), accepted papers (CSV import from CMT, coverage status), visa letter requests, a pricing editor, and payee/bank settings.

Non-goals for this round: Program and Sessions pages, coupon codes, group registration, a PDF receipt, issuing refunds from the site (refunds happen in the PayPal dashboard), and multi-currency pricing.

Anti-goals, unchanged from the main spec:
- A price that the browser can influence.
- A registration marked paid without the server confirming it with PayPal.
- PayPal secrets in the repo or in this chat.

## 3. Approaches considered

| Approach | Trade-off | Decision |
|---|---|---|
| **A. PayPal payment links** (the organizer's existing no-code link) | Nothing to build, but each link has one fixed price, PayPal does not tell the site who paid, and the organizer must match payments by hand | Rejected by the organizer |
| **B. PayPal Orders v2 REST + JS SDK buttons** | More to build; exact server-computed amounts, automatic confirmation, refunds recorded by webhook | **Chosen by the organizer** |

## 4. Pricing model (changed)

Categories **(changed)**: the main spec had Author / Student-IEEE / Industry / Attendee. They are now:

| Key | Label | Early Bird (until May 31, 2027) | Regular (until registration closes) |
|---|---|---|---|
| `academic_ieee` | Academician, IEEE member | $650 | $750 |
| `academic` | Academician, non-member | $750 | $850 |
| `industry_ieee` | Industry, IEEE member | $1,099 | $1,199 |
| `industry` | Industry, non-member | $1,195 | $1,295 |
| `student` | Student | $450 | $550 |
| `listener` | Listener / Attendee | $350 | $450 |

The first four rows are GAISS 2026's Early and Regular rates. Student and Listener rates were set by the builder from 2026 IEEE conferences in the USA (CDC, ICEBE, IGET), and the organizer approved them.

- These are **in-person** prices. **(changed)** The **virtual** price is the in-person price minus one **virtual discount**, default **$200**, never below $0. There is no separate virtual table.
- **Extra paper fee:** **$200** for each paper after the first on one registration.
- **Extra page fee:** **$100** per page beyond 6, at most 2 pages per paper (matches the CFP: 6 pages, up to 8 for a fee).
- **Early Bird ends** May 31, 2027, 23:59 US Eastern. **Registration closes** July 1, 2027, 23:59 US Eastern. **Registration opens** April 15, 2027, 00:00 US Eastern. All three are set in admin.
- Every amount above, the discount and the dates are edited by the organizer on the **Admin → Settings** page, in a **Registration fees** section (admin role only; organizer's request). No code change or redeploy is needed, and the public fee table updates at once. The seed inserts the values above.
- `getPrice` stays a pure function, the only source of truth for the fee table and the server order amount:
  `getPrice({ category, mode, now, papers: { extraPages: number }[] }, config) → { base, virtualDiscount, extraPapers, extraPages, total }` in cents.
  The server derives the papers from validated paper IDs, never from a client-sent count.

## 5. Papers and authors (changed)

- "Author" is no longer a category. **(changed)** A registrant in any category **except Listener** may add one or more accepted **paper IDs** (from CMT). That registration then covers those papers. Listeners cannot add papers.
- Each paper ID must be on the **accepted papers list** (Admin → Accepted papers, CSV import from CMT). An unknown ID, or a paper already covered by a `paid` / `paid_offline` registration, is rejected with a clear message. Titles fill in from the list.
- For each paper the registrant chooses **extra pages: 0, 1 or 2**. The organizer checks this against the camera-ready file (builder's call: CMT's export does not carry page counts).
- **(changed)** The main spec's per-paper "present remotely" choice is dropped. A paper is presented remotely exactly when the registration's attendance mode is virtual (builder's call: one choice instead of two that can disagree).
- An Academician, Industry or Student registration with no papers is valid, for example a co-author who attends.

## 6. Registration form

Fields from the main spec: full name, email, affiliation, job title (optional), country, phone (optional), category, attendance mode, dietary and accessibility needs (in person only, optional), a visa letter checkbox, and consent to the privacy policy and terms. Changes:
- IEEE categories ask for an **IEEE member number** (required). Student asks for an **institution and student ID** (required). The organizer verifies these by hand.
- The papers section appears for every category except Listener.
- A live price summary shows base, virtual discount, extra papers, extra pages and total. It is computed in the browser with the same `getPrice` for display only. The server recomputes it.
- The in-person option is disabled when the Registration fees settings have **in-person closed** switched on. The form is disabled outside the open/close dates or when **registration closed** is switched on.
- Honeypot field and a rate limit (as on the contact form).

## 7. Payment flow

As in the main spec §9 "Payment flow (server-verified)", with these details:
- Registration number format `CP27-0001`, from the active edition.
- `POST /api/paypal/create-order` validates the form, prices it, inserts a `pending` registration, creates the PayPal order (`intent: CAPTURE`, USD, `custom_id` = registration id, `invoice_id` = reg number), and returns the order id.
- `POST /api/paypal/capture-order` captures and verifies: status `COMPLETED`, amount, currency and `custom_id`. It marks the registration `paid`, re-checks each paper's coverage (a clash still marks `paid` but sets a **duplicate paper** flag), and sends the receipt and organizer notification.
- `POST /api/paypal/webhook` verifies the signature with PayPal's verify-webhook-signature API. It handles `PAYMENT.CAPTURE.COMPLETED`, `PAYMENT.CAPTURE.REFUNDED` and `PAYMENT.CAPTURE.DENIED`. Every event is logged in `payment_events` by its PayPal event id, so a repeat event changes nothing.
- The confirmation page is `/registration/confirmation/[regNo]?t=<token>`. The token is a random 32-byte value stored hashed. Without the right token the page is a 404.
- The PayPal client is a small module that calls the REST API with `fetch`. Its base URL comes from `PAYPAL_ENV` (`sandbox` | `live`), and tests can point it at a local fake with `PAYPAL_API_BASE`.

Statuses are as in the main spec: `pending` → `paid` → (`partially_refunded` | `refunded`). The admin also has `paid_offline` and `cancelled`.

## 8. Bank transfer (payers in India)

The form shows **"Paying from India? Pay by bank transfer"**. Choosing it saves the registration as `pending` with payment method `bank_transfer`. The confirmation page and email show the amount, the reg number to quote, and Futuregen's bank and UPI details from Admin → Settings. The organizer marks it `paid_offline` when the money arrives, which sends the receipt.

## 9. Receipts and payee

The receipt (email and confirmation page) shows reg number, name, category, mode, papers, line items, total, date paid, and PayPal transaction id or "bank transfer". The payee is **Futuregen Research Foundation**, with the legal name, address and registration/tax IDs from Admin → Settings (new fields). The receipt never says the conference is hosted by Messiah University. The venue line names it as the venue only.

## 10. Admin

| Screen | Role | Contents |
|---|---|---|
| Settings → Registration fees | admin | 12 in-person prices, virtual discount, extra paper fee, extra page fee, early-bird end, open and close dates, "in-person closed" and "registration closed" switches |
| Registrations | admin | Table with search and filters (status, category, mode, has papers, visa, duplicate-paper flag); detail view; edit non-payment fields; mark `paid_offline` / `cancelled`; record a manual refund for offline payments; CSV export of the filtered set |
| Accepted papers | admin | CSV import (paper ID, title, authors, author emails, track), add/edit by hand, covered / not covered and by whom, "not covered" filter, CSV export |
| Visa requests | admin | List linked to the registration; status requested / letter sent; CSV export |
| Settings | admin | Adds payee legal name, address, tax/registration IDs, bank transfer details |
| Dashboard | admin | Adds counts by status, category and mode, and revenue net of refunds |

Editors do not see registrations, payments or visa data.

## 11. Visa letter request

After payment, registrants who ticked the visa box are linked to `/registration/visa?reg=…&t=…`, using the same token as the confirmation page. They enter: passport name, nationality, passport number, date of birth, paper ID/title (optional), and embassy or consulate location. The Privacy page must say this data is collected and how long it is kept, before registration opens.

## 12. Configuration

Env vars: `PAYPAL_ENV`, `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_WEBHOOK_ID`, `NEXT_PUBLIC_PAYPAL_CLIENT_ID`, and `PAYPAL_API_BASE` (tests only). Local development uses sandbox credentials. The organizer types the secret into `.env` and later into Hostinger's environment settings. It is never sent in chat or committed.

## 13. Testing

- Unit: `getPrice` (every category, both modes, both periods, the boundary minute, extra papers, extra pages, discount floor at $0), form validation, and receipt rendering.
- DB: registration create/capture/webhook against a fake PayPal, including amount mismatch, replayed webhook, refund, duplicate paper, and a closed registration.
- E2E: the form, through to a sandbox-free fake PayPal approval; bank transfer; admin CSV import and export.
- A manual pass with real PayPal sandbox accounts before going live.

## 14. Left to the builder

Table and column names, admin screen layout, the CSV column mapping for CMT's export (to be checked against a real export), and how the PayPal button looks.

## 15. Open items for the organizer (not blocking the build)

- PayPal **Sandbox Client ID** (and, before going live, the live Client ID). The secrets are typed in by the organizer.
- Futuregen's legal name, address and registration/tax IDs; bank and UPI details. These can be entered in Admin → Settings.
- Refund policy wording on the Terms page, and the visa data notice on the Privacy page, before registration opens.
