# CyberPulse Visual Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle the public site to the approved mockup v4: a photo hero, a short home page that links to separate pages, a shared banner and layout for every inner page, admin-replaceable photos, and "Cloud" added to the name and the pillars.

**Architecture:**
- **Photos:** stock photos are bundled in `public/images/stock/` and described by one registry (`src/lib/photos.ts`). A new `site_photos` table holds organizer overrides per slot. A cached `getSitePhotos()` query, tagged `photos`, resolves each slot to an override or the default.
- **Shared components:** `PageBanner`, `OnThisPage`, `SectionTitle` and `Reveal` replace the plain `PageShell`. The home page is recomposed from new and restyled components.

**Tech Stack:** Next.js 16.5 (App Router, cacheComponents), React 19, TypeScript, Tailwind 4, Drizzle/MySQL, Vitest + Testing Library, Playwright. `next/image` for photos.

**Spec:** `docs/superpowers/specs/2026-12-22-cyberpulse-redesign-design.md` (visual reference: `docs/superpowers/specs/2026-12-22-redesign-mockup-v4.html`). It builds on `docs/superpowers/specs/2026-12-21-cyberpulse-website-design.md`.

## Global Constraints

- **Palette and fonts:**
  - Use only the existing tokens: navy #002856, navy-deep #001A3A, navy-700 #2E4B76, blue #1C8AC2, sky #75ADCF, gold #E5AE3A (never small text on white), purple #614495, teal #0B7367, gray #5B6770, paper #F4F6FB, ink #1A2437.
  - Fonts: font-heading (Space Grotesk), font-body (Noto Sans), font-mono (JetBrains Mono).
- **Conference name, exact:** "International Conference on Cybersecurity, AI, Cloud, and Cyber-Physical Systems". **Tagline, exact:** "Where Intelligent Defense Meets Connected Systems".
- **Organizer and venue:**
  - Futuregen Research Foundation (India) is the organizer. Messiah University is the venue only. Never write "hosted by Messiah".
  - A stock photo used for the venue must show the caption "Placeholder photo" until the organizer uploads one.
- **Do not reproduce these GAISS elements:**
  - a scrolling marquee;
  - a numbered "01–04" why-attend card row;
  - an uppercase "READY TO JOIN" CTA with a photo strip;
  - eyebrow-with-underline plus two-tone headings as the section-header system.
- **No invented facts:** no speakers, prices, exact conference dates or page limits.
- **IEEE text, exact:** "IEEE technical co-sponsorship requested". **CPE text, exact:** "eligible for self-reported CPE credits (e.g., ISC2)".
- **Photos:**
  - Unsplash licence only. Download into the repo; never hotlink.
  - No visible logos or brand names in any photo.
  - Credits go in `public/images/stock/CREDITS.md`.
- **Accessibility:**
  - WCAG 2.1 AA: text on photos keeps AA contrast through a navy tint.
  - Exactly one h1 per page.
  - Usable at 320px width.
  - `prefers-reduced-motion` disables all motion.
- **Admin:** the admin keeps its current look. Every new admin action calls `requireRole` first. Photos are content, so both `admin` and `editor` may manage them.
- **Commits:** every commit message ends with a blank line and then exactly `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- **Next.js:** read `AGENTS.md`. This Next.js differs from training data, so check `node_modules/next/dist/docs/` before using `next/image`, metadata or cache APIs.

## Review Focus

1. **Organizer uploads a portrait or very small photo for the hero:** the hero still covers the full width (`object-cover`), the text stays readable, and nothing overflows. → Task 4 test asserts `object-cover` and the tint layer.
2. **Organizer clears a photo they uploaded:** the slot falls back to the bundled default, and the venue placeholder caption returns. → Task 2 DB test.
3. **No "Paper submission" date exists, or the conference dates are unset:**
   - the facts strip shows "To be announced" or "July 2027 · Dates TBA";
   - no countdown appears;
   - no Explore tile shows "undefined".

   → Task 4 and Task 5 tests.
4. **Keyboard user on a long page:** the "On this page" links move focus to the target h2 and mark the current one with `aria-current="location"`. → Task 6 test.
5. **Reduced-motion user:** `Reveal` renders content visible, with no opacity-0 start state. → Task 3 test.

---

### Task 1: Stock photos and the photo registry

**Files:**
- Create: `public/images/stock/*.jpg`, `public/images/stock/CREDITS.md`, `src/lib/photos.ts`
- Test: `tests/unit/photos.test.ts`

**Interfaces:**
- Produces:
  - `type PhotoSlot = "home_hero" | "about" | "cfp" | "committees" | "submission" | "venue" | "contact" | "keynotes" | "program" | "registration"`
  - `PHOTO_SLOTS: readonly PhotoSlot[]` (that order)
  - `PHOTO_LABELS: Record<PhotoSlot, string>`, for example `home_hero: "Home page hero"` and `venue: "Venue page banner"`
  - `DEFAULT_PHOTOS: Record<PhotoSlot, { src: string; alt: string }>`, where `src` is `/images/stock/<file>.jpg`
  - `PLACEHOLDER_SLOTS: readonly PhotoSlot[] = ["venue"]`

- [ ] **Step 1: Download the photos.** Download 10 Unsplash photos at 2000px wide, around 80% JPEG quality, under 400 KB each. Use the `?w=2000&q=80&fm=jpg` query.
  - The mockup's photo IDs are acceptable:
    - `1540575467063-178a50c2df87`: home_hero and cfp, a seated audience seen from behind;
    - `1515187029135-18ee286d815b`: committees;
    - `1511578314322-379afb476865`: venue, a lecture hall;
    - `1505373877841-8d25f7d46678`: keynotes, a stage;
    - `1544531586-fde5298cdd40`: about, a speaker with an audience;
    - `1524178232363-1fb2b075b655`: submission, a classroom presentation;
    - `1517048676732-d65bc937f952`: contact, people at a table;
    - `1556761175-5973dc0f32e7`: program;
    - `1531482615713-2afd69097998`: registration.
  - Look at each photo before you keep it. **Reject any photo with readable logos or brand signs.**
  - Write `CREDITS.md`: one line per file with the Unsplash photo URL and the photographer. Find the photographer on the photo's page through the `https://unsplash.com/photos/<id>` redirect.
- [ ] **Step 2: Write the failing test.** The test checks that every slot in `PHOTO_SLOTS` has a `DEFAULT_PHOTOS` entry whose file exists under `public/` and is at most 400 KB. It also checks that every alt is non-empty, that `PLACEHOLDER_SLOTS` equals `["venue"]`, and that CREDITS.md mentions every file name.
- [ ] **Step 3: Run it.** `npx vitest run tests/unit/photos.test.ts`. It must FAIL because the module is missing.
- [ ] **Step 4: Implement `src/lib/photos.ts`.**
- [ ] **Step 5: Run it again.** The test must PASS. Then commit with the message `feat(site): bundle stock photos and photo registry`.

### Task 2: Replaceable photos (data, query, admin page)

**Files:**
- Modify: `src/db/schema.ts`; add a migration (`npm run db:generate`)
- Modify: `src/lib/uploads.ts` (add folder `"site"`), `src/lib/revalidate.ts` (add tag `"photos"`), `src/components/admin/AdminNav.tsx` (add `{ href: "/admin/photos", label: "Photos" }` after Sponsors)
- Create:
  - `src/db/queries/photos.ts`
  - `src/app/admin/(protected)/photos/page.tsx`, `actions.ts` and `PhotoForm.tsx`
- Test: `tests/db/photos.test.ts`, `tests/unit/photos-admin.test.tsx`

**Interfaces:**
- Consumes: Task 1 registry; `saveImage`, `deleteImage` and `UploadError` (`src/lib/uploads.ts`); `ImageField`; `requireRole`; `withFormGuard` (look up its name in `src/lib/form-guard.ts`); `activeEdition()`.
- Produces:
  - **Table `site_photos`:** `edition int`, `slot varchar(40)`, `path varchar(255) not null`, `alt varchar(255) not null`, `updatedAt timestamp`, with primary key `(edition, slot)`.
  - `type ResolvedPhoto = { src: string; alt: string; isPlaceholder: boolean }`
  - `getSitePhotos(): Promise<Record<PhotoSlot, ResolvedPhoto>>` uses `"use cache"` and `cacheTag("photos")`. It returns an override when one exists, otherwise the default. `isPlaceholder` is true only when the default is used and the slot is in `PLACEHOLDER_SLOTS`.
  - Server actions:
    - `savePhoto(slot: PhotoSlot, formData: FormData): Promise<{ ok: true } | { ok: false; errors: Record<string,string[]> }>`
    - `resetPhoto(slot: PhotoSlot): Promise<{ ok: true } | { ok: false; error: string }>`
    - Both call `requireRole("admin","editor")` first and `revalidatePublic("photos")` on success.

- [ ] **Step 1: Write the failing DB tests.** Exact cases:
  - with no rows, `getSitePhotosUncached()` returns the defaults, and `venue.isPlaceholder === true`;
  - after `savePhoto("venue", fd(file, "Campus hall"))`, venue has `src` starting `/uploads/site/`, `alt "Campus hall"` and `isPlaceholder false`;
  - `resetPhoto("venue")` deletes the row and the file (spy on `deleteImage`) and restores `isPlaceholder true`;
  - empty alt gives the error `"Alt text is required for a photo"`;
  - an unknown slot `"evil"` gives `{ ok:false }` without writing;
  - as an editor, saving works; signed out, it rejects with `AuthGuardError`.
- [ ] **Step 2: Run the DB tests.** `npm run test:db -- photos` must FAIL.
- [ ] **Step 3: Implement the schema, migration, query and actions.** Replacing a photo deletes the old file only after the database write succeeds, which is the committee pattern. Validate `slot` against `PHOTO_SLOTS`.
- [ ] **Step 4: Build the admin page and form.**
  - The page lists every slot with its label, the current image (the default is marked "Default photo") and an `ImageField`.
  - Each slot has a Save button, plus a "Use default photo" button that is shown only when an override exists.
  - Use the preventDefault + startTransition form pattern from `SettingsForm.tsx`, so typed alt text survives a failed save.
  - The unit test covers: every `PHOTO_LABELS` value is rendered, and the reset button appears only for overridden slots.
- [ ] **Step 5: Migrate and test.** Migrate the dev and test databases (see `docs/deploy-hostinger.md` §6). Then run `npm run test:db` and `npm test`; both must PASS. Commit with the message `feat(admin): replaceable site photos`.

### Task 3: Brand name, four pillars and shared building blocks

**Files:**
- Create: `src/lib/brand.ts`, `src/components/site/SectionTitle.tsx`, `src/components/site/Reveal.tsx`
- Modify:
  - `src/components/site/Pillars.tsx` (four pillars);
  - `src/content/about.tsx`;
  - `src/app/(public)/page.tsx` metadata, plus every metadata `description` that lists the topics;
  - `src/app/layout.tsx` root description, if it lists them.
- Test: `tests/unit/brand.test.tsx`; update `tests/unit/content.test.tsx` (Pillars)

**Interfaces:**
- Produces:
  - `CONFERENCE_NAME = "International Conference on Cybersecurity, AI, Cloud, and Cyber-Physical Systems"`
  - `TAGLINE = "Where Intelligent Defense Meets Connected Systems"`
  - `SectionTitle({ index, id, title, intro? }: { index: number; id: string; title: string; intro?: string })` renders a mono `/0{index}` and an `h2#id`.
  - `Reveal({ children, as? })` is a client component that fades and lifts its children when they first enter the viewport, using IntersectionObserver. Under reduced motion, or before hydration, it renders them fully visible.

- [ ] **Step 1: Write the failing tests.**
  - **Pillars:** the h3s, in order, are `["Cybersecurity","Applied & Trustworthy AI","Cloud","Cyber-Physical Systems"]`. The Cloud text is exactly "Securing cloud platforms, services and the networks that connect them." The Cybersecurity text is exactly "Defending networks, systems and data against evolving threats."
  - **About** contains `CONFERENCE_NAME`. A grep test checks that no file in `src/` still contains "Cybersecurity, AI, and Cyber-Physical".
  - **SectionTitle** renders `/01` and an `h2` with the given id.
  - **Reveal:** with `matchMedia('(prefers-reduced-motion: reduce)')` matching, the wrapper has no `opacity-0` class.
- [ ] **Step 2: Run the tests.** They must FAIL.
- [ ] **Step 3: Implement.** Pillar top bars and icons:
  - Cybersecurity: blue;
  - AI: purple;
  - Cloud: sky bar with a navy-700 icon;
  - CPS: teal.

  The icons are inline SVG with `aria-hidden`. Pillars sit in a four-column bordered row on large screens and become two by two, then a single column, on smaller ones.
- [ ] **Step 4: Run the tests.** `npm test` must PASS. Commit with the message `feat(site): add Cloud to the name and pillars; shared section title and reveal`.

### Task 4: Header, footer and home hero

**Files:**
- Modify: `src/components/site/Header.tsx`, `MobileNav.tsx`, `Footer.tsx`, `Hero.tsx`, `src/app/(public)/page.tsx` (pass photos to the hero)
- Create: `src/components/site/HeroFacts.tsx`
- Test: update `tests/unit/hero.test.tsx` and `tests/unit/header.test.tsx`; add `tests/unit/footer.test.tsx`

**Interfaces:**
- Consumes: `getSitePhotos()` (Task 2); `CONFERENCE_NAME` and `TAGLINE` (Task 3); `formatDateRange`, `formatCalendarDate`, `Countdown` and `PulseLine` (existing).
- Produces:
  - `Hero({ settings, photo, deadline }: { settings: Settings; photo: ResolvedPhoto; deadline: ImportantDate | undefined })`
  - `HeroFacts({ venue, dates, deadline, format })`
  - The deadline is the date whose label starts with "Paper submission". Move that lookup into `src/lib/dates.ts` as `findPaperDeadline(dates)`, and use it in CfpBand too.

- [ ] **Step 1: Write the failing tests.**
  - **Hero:**
    - the h1 text is "CyberPulse 2027";
    - `CONFERENCE_NAME` and `TAGLINE` are present;
    - the background `img` has the photo's alt (or `alt=""` with `aria-hidden` if decorative; pick one and test it) and the class `object-cover`;
    - a tint layer is present;
    - the links are "Submit a paper" → `/submission` and "Registration opens April 2027" → `/registration`.
  - **Facts:** the four labels are Venue, Dates, Paper submission and Format.
    - With null dates: "July 2027 · Dates TBA", and no countdown.
    - With no deadline: "To be announced".
    - The Format value is "In person + remote".
    - The Venue value comes from `settings.locationLine`.
  - **Countdown:** keep the existing countdown tests, adjusted for the new placement.
  - **Header:** the header is solid navy on every route, including `/`. The link for the current route has `aria-current="page"`.
  - **Footer:** the column headings are "Conference", "Authors" and "Attend". It keeps the "Organized by Futuregen Research Foundation (India)" and "Venue:" lines and the Privacy and Terms links.
- [ ] **Step 2: Run the tests.** They must FAIL.
- [ ] **Step 3: Implement to match mockup v4.**
  - Use a `next/image` `fill` + `priority` background with a navy gradient tint and a dot grid. The dot grid is a CSS radial-gradient utility in `globals.css`, named `bg-dot-grid`.
  - Center the title and add the four-color bottom stripe.
  - Stack the facts strip in two columns below `sm`.
  - Remove the transparent-header code path.
- [ ] **Step 4: Run the tests.** `npm test` must PASS. Commit with the message `feat(site): photo hero, solid header with current page, four-column footer`.

### Task 5: Rest of the home page (Explore tiles, dates rail, CFP band, sponsors)

**Files:**
- Create: `src/components/site/ExploreGrid.tsx`
- Modify:
  - `src/components/site/Timeline.tsx` (the rail style; keep its props and status logic);
  - `CfpBand.tsx`, `LogoStrip.tsx` (styling only), and `src/app/(public)/page.tsx`.
- Test: `tests/unit/explore-grid.test.tsx`; update `tests/unit/timeline-view.test.tsx` and `content.test.tsx` (CfpBand)

**Interfaces:**
- Consumes: `getSitePhotos()`; `findPaperDeadline`; `SectionTitle`; `Reveal`.
- Produces: `ExploreGrid({ photos, deadline, locationLine }: { photos: Record<PhotoSlot, ResolvedPhoto>; deadline: ImportantDate | undefined; locationLine: string })`

- [ ] **Step 1: Write the failing tests.**
  - **ExploreGrid:** it renders six links in this order: Call for Papers → `/call-for-papers`, Committees → `/committees`, Keynotes → `/keynotes`, Venue → `/venue`, Program → `/program`, Registration → `/registration`.
    - Each link's accessible name starts with its title.
    - The status lines:
      - CFP: "Deadline {formatCalendarDate}", or "Deadline to be announced" with no deadline;
      - Committees: "Chairs and program committee";
      - Keynotes: "Speakers announced April 2027";
      - Venue: `locationLine`;
      - Program: "Full schedule coming in 2027";
      - Registration: "Opens April 2027, in person or remote".
    - The Venue tile shows "Placeholder photo" when `photos.venue.isPlaceholder`.
    - No tile text contains "undefined".
  - **Home page composition:** the section order is Hero, Pillars (/01), Explore (/02), Important dates (/03), the CFP band, then Sponsors and partners (/04). There is no keynote teaser.
  - **Timeline:** keep the existing status tests; the next item shows "NEXT".
  - **Conference item:** the home rail ends with a "Conference" item. Its date is `formatDateRange(start, end)` when the conference dates are set, otherwise "July 2027". Render it in blue. Pass this item as a prop, `conference: string`, so `Timeline` stays generic.
- [ ] **Step 2: Run the tests.** They must FAIL.
- [ ] **Step 3: Implement.**
  - **Bento layout:** six columns on `lg`, matching mockup v4. CFP spans three columns and two rows; Committees and Keynotes span three; Venue, Program and Registration span two each. Below `lg`, the tiles become two columns, then one.
  - **Tile backgrounds:** Keynotes is a purple gradient, Program a teal gradient and Registration a blue gradient. The others use photos with a navy tint.
  - **Sponsors:** add a "Become a sponsor" tile linking to `/contact`.
  - Wrap the sections in `Reveal`.
- [ ] **Step 4: Run the tests.** `npm test` must PASS. Commit with the message `feat(site): home explore grid, dates rail and restyled bands`.

### Task 6: Shared inner-page layout on every public page

**Files:**
- Create: `src/components/site/PageBanner.tsx`, `src/components/site/OnThisPage.tsx`
- Modify:
  - `src/components/site/PageShell.tsx`, the new signature below;
  - every page under `src/app/(public)/*/page.tsx` except the home page;
  - `src/content/*.tsx`, to give their h2s ids;
  - `ComingSoon.tsx`, `CommitteeGrid.tsx` and the track cards in `cfp.tsx`, for styling.
- Test: `tests/unit/page-shell.test.tsx`; update `content.test.tsx` and `legal.test.tsx` where the structure changed

**Interfaces:**
- Consumes: `getSitePhotos()`; `ResolvedPhoto`.
- Produces:
  - `PageShell({ title, intro, crumb, photo?, chips?, toc?, children })` where:
    - `title: string` is rendered as the h1;
    - `intro: string`;
    - `crumb: string`, e.g. `"call-for-papers"`;
    - `photo?: ResolvedPhoto`;
    - `chips?: string[]`;
    - `toc?: { id: string; label: string }[]`;
    - `children: ReactNode`.
  - `PageBanner` handles the photo, mask, breadcrumb, h1, intro, chips, stripe and the placeholder caption.
  - `OnThisPage({ items })` is a client component:
    - a sticky list on `lg`;
    - a `<details>` element labelled "On this page" below `lg`;
    - IntersectionObserver marks the visible section with `aria-current="location"`.

- [ ] **Step 1: Write the failing tests.**
  - **PageShell:**
    - exactly one h1, equal to `title`;
    - the breadcrumb text is "home / call-for-papers", and "home" links to `/`;
    - the chips render;
    - with a photo, an img is present;
    - with `photo.isPlaceholder`, "Placeholder photo" is shown;
    - with `toc`, there is a nav labelled "On this page" with links `#id`;
    - without `toc`, there is no such nav.
  - **OnThisPage:** clicking a link moves focus to the target heading, which has `tabIndex={-1}`.
  - **Every page:** a test renders each page's content and checks that each toc id exists as an h2 id.
- [ ] **Step 2: Run the tests.** They must FAIL.
- [ ] **Step 3: Implement and apply to all 11 pages.**
  - **Banner photo slots:** about → `about`; call-for-papers → `cfp`; committees, submission, venue, contact, keynotes, program and registration → the slot with the same name. Privacy and terms have no photo.
  - **Pages with a toc:** About, CFP, Submission, Venue, Privacy and Terms. The intros are one sentence each; write them from the existing page copy and add `{/* ORGANIZER: review */}`.
  - **Chips:** CFP: `["deadline · {date}", "IEEE template", "4 tracks"]`, with the deadline chip left out if there is no deadline. Venue: `["Hybrid", "Visa letters by {date}"]`, with the second left out if that date is missing.
  - **Track cards** use the track colors as a top border, laid out in two columns.
- [ ] **Step 4: Run the tests.** `npm test` and `npm run typecheck` must PASS. Commit with the message `feat(site): shared page banner and on-this-page layout`.

### Task 7: End-to-end, accessibility and visual check

**Files:**
- Modify: `tests/e2e/launch1.spec.ts`
- Create: `tests/e2e/redesign.spec.ts`

- [ ] **Step 1: Write the e2e tests.**
  - For every sitemap route, at 320px and at 1440px:
    - there is exactly one h1;
    - `document.documentElement.scrollWidth <= window.innerWidth`, meaning no horizontal overflow;
    - every `img` has an `alt` attribute;
    - the page does not contain "hosted by Messiah".
  - The home page shows "Four pillars" and the six Explore links.
  - Photo override round trip: sign in as the seeded test admin, open `/admin/photos`, upload a small PNG fixture for "Venue page banner" with alt "Test hall", then check that `/venue` shows an img with alt "Test hall" and no "Placeholder photo".
- [ ] **Step 2: Run everything.** `npm run test:e2e`, `npm test`, `npm run test:db`, `npm run typecheck` and `npm run lint` must all PASS.
- [ ] **Step 3: Visual check.**
  - Capture screenshots of `/`, `/call-for-papers`, `/committees` and `/venue` at 390px and 1440px into the scratchpad.
  - Compare them with mockup v4 and fix any visible mismatch, such as spacing, wrapping or contrast.
  - Note in the report what you compared.
- [ ] **Step 4: Commit** with the message `test(e2e): redesign coverage`.
