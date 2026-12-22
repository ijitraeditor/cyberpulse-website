# CyberPulse 2027: visual redesign

**Status:** approved by the organizer on 2026-12-22, after mockups v1 to v4.
**Approved mockup:** `docs/superpowers/specs/2026-12-22-redesign-mockup-v4.html`. Open it in a browser. It is the visual reference for this design.
**Builds on:** `2026-12-21-cyberpulse-website-design.md`. Everything in that design stays the same unless this document changes it.

## 1. Intent

The organizer wants the public site to feel as polished and complete as a top-tier conference site. They named https://gaiss.info/ as the quality bar. The site must keep its own brand colors and fonts.

The site must not look copied from GAISS. Each topic gets its own page, and the home page is a short entrance that sends visitors to those pages.

## 2. Goals, non-goals, anti-goals

**Goals**
- A photo-led hero on the home page, plus a consistent, polished look on every public page.
- Stock photography now, which the organizer can replace with their own photos from the admin.
- "Cloud" added to the conference name and as a fourth pillar.

**Non-goals**
- No new content types: no speakers data, schedule or prices. Those come with Plan 2.
- Admin pages keep their current look.
- No scroll animations beyond a gentle fade-in, which respects `prefers-reduced-motion`.

**Anti-goals** (failure even if the code works)
- Reproducing GAISS signature elements other than the hero:
  - the scrolling topic marquee;
  - the numbered "01–04" why-attend card row;
  - the uppercase "READY TO JOIN…" call-to-action with a photo strip;
  - eyebrow labels with an underline rule plus two-tone headings as the main section-header system.
- Putting all content on one long home page.
- Any image or wording that suggests Messiah University hosts or organizes the conference. A stock photo shown as the venue must say it is a placeholder.
- Invented facts: speakers, prices, exact conference dates or page limits.

## 3. Constraints

- **Unchanged rules:** the existing palette and fonts (Space Grotesk, Noto Sans, JetBrains Mono), WCAG 2.1 AA, and the existing copy rules: Futuregen is the organizer, Messiah is the venue only, the IEEE status text, and the CPE wording.
- **Photos:** Unsplash licence only. Download them into the repo (`public/images/stock/`) and serve them with `next/image`. Do not hotlink. Keep a credits file listing each photo's Unsplash URL and photographer.
- **Text on photos:** must keep AA contrast, using a navy tint over the photo as in the mockup.
- **Existing behavior must keep working:**
  - the cached data reads and the tag-based refresh after admin saves;
  - the countdown and the TBA states;
  - mobile layout from 320px up;
  - the existing tests, except the tests that assert old copy or structure, which may be updated.

## 4. Approaches considered

1. **Home page only:** rebuild the home page and leave the inner pages as they are. Rejected because the jump in quality between pages would be obvious.
2. **Home page plus a shared look for every public page.** **Chosen by the organizer.**
3. **Option 2 plus heavy motion:** a marquee, a photo carousel and scroll effects. Rejected because of the cost to speed and accessibility, and because it moves closer to GAISS.

## 5. Decided design (see mockup v4)

### 5.1 Conference name
The name becomes: **"International Conference on Cybersecurity, AI, Cloud, and Cyber-Physical Systems"**. Update it everywhere it appears: Hero, About, metadata descriptions, footer and email templates, if any. The tagline stays "Where Intelligent Defense Meets Connected Systems".

### 5.2 Home page, top to bottom
1. **Header:** solid deep navy, with the logo, "Organized by Futuregen Research Foundation", the nav and a gold Register button. This replaces the transparent home header. Builder's call if a transparent header over the hero works better, as long as contrast holds.
2. **Hero:**
   - A full-width background photo of a conference audience seen from behind. The mockup uses Unsplash `photo-1540575467063-178a50c2df87`.
   - A navy gradient tint and a faint dot-grid texture over the photo.
   - Centered on top:
     - a mono kicker line;
     - a large "CyberPulse **2027**" title, with "2027" in sky blue;
     - the full conference name plus the tagline;
     - a gold "Submit a paper" button and an outline Registration button that reads "Registration opens April 2027" until registration opens;
     - the pulse line;
     - a four-column key-facts strip: Venue, Dates (TBA chip until set), Paper submission (next deadline, with a "CFP open" chip) and Format.
   - The **countdown** stays and sits under the facts strip or the buttons; placement is the builder's call. It follows the existing rules (conference date when set, otherwise none).
   - A purple-to-blue-to-sky-to-teal stripe runs along the bottom edge.
3. **/01 "Four pillars, one conference":** four columns, each with a colored top bar, a line icon, a title and one line of text:
   - Cybersecurity (blue): "Defending networks, systems and data against evolving threats."
   - Applied & Trustworthy AI (purple)
   - Cloud (sky bar, navy-700 icon): "Securing cloud platforms, services and the networks that connect them."
   - Cyber-Physical Systems (teal)
4. **/02 "Explore CyberPulse":** a bento grid of large linked tiles, each opening its own page:
   - Call for Papers: a large photo tile;
   - Committees: photo;
   - Keynotes: purple gradient;
   - Venue: photo;
   - Program: teal gradient;
   - Registration: blue gradient.

   Each tile has a mono label ("// authors"), a title, one line of real status text from settings and dates where possible, and a round arrow. The whole tile is one link with a meaningful accessible name.
5. **/03 Important dates:** the existing timeline restyled as a rail. The next deadline gets a gold dot and a "NEXT" tag. The "Conference" item comes last.
6. **Call for Papers band:** navy, with the deadline in mono, a pulse line and a gold button. Keep the existing date-driven text.
7. **/04 Sponsors and partners:** the existing LogoStrip, restyled, with a "Become a sponsor" tile linking to /contact.
8. **Footer:** four columns (brand plus organizer and venue lines, Conference, Authors, Attend), then the bottom row with © and Privacy and Terms.

The keynote teaser, FAQ, tracks list and venue details are **removed from the home page**. They live on their own pages.

### 5.3 Shared inner-page look, applied to every public page except Home
- **Page banner:**
  - deep navy, with a photo on the right that fades in from the left (mask) at about 55% opacity;
  - a mono breadcrumb ("home / call-for-papers");
  - a large h1 and a one-sentence intro;
  - optional fact chips, e.g. "deadline · Mar 15, 2027";
  - the four-color stripe along the bottom.

  Each page has its own banner photo; the banner for Privacy and Terms has no photo.
- **On-this-page menu:** long pages get a sticky table of contents on the left on desktop, built from their h2s. On mobile it becomes a collapsed "On this page" control above the content. The long pages are About, CFP, Submission, Venue, Privacy and Terms. Committees and Contact may skip it (builder's call).
- **Content styling:**
  - cards with a colored top border (tracks use the track colors);
  - a soft paper-background callout box for calls to action;
  - section numbering "/01" in mono is used on Home only.
- **Pages covered:** About, Call for Papers, Committees, Submission, Venue, Contact, Keynotes, Program, Registration (the three "opening soon" pages use the banner plus the existing coming-soon content), Privacy and Terms.
- **Nav:** the active page is marked in the header (sky underline) and with `aria-current="page"`.

### 5.4 Replaceable photos (admin)
- Add image settings to the existing Settings admin, reusing ImageField with required alt text:
  - **Home hero photo**;
  - one **banner photo per inner page** (About, CFP, Committees, Submission, Venue, Contact, Keynotes, Program, Registration);
  - photos for the home Explore tiles. These may reuse the matching page banner photos (builder's call).
- When a photo is not set, the bundled stock default is used.
- The venue banner and tile must show a small "Placeholder photo" caption while the stock default is in use.

### 5.5 Motion
- Sections fade up gently on first view. Nothing moves when `prefers-reduced-motion` is set.
- The countdown keeps its existing behavior.

## 6. Left to the builder

- Exact spacing and type scale, matching the mockup.
- The mobile layouts of the bento grid, rail and facts strip. They must be usable at 320px.
- Which stock photo goes where. Choose from free Unsplash images; no logos or brand names may be visible in them. The photos used in the mockup are acceptable.
- Whether the bento tiles reuse banner photos.
- How the settings schema stores the image paths (columns or JSON).
- Component structure, as long as it is shared rather than copied per page.
