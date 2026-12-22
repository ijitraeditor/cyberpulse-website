/** Photo slots the organizer can replace in Admin → Photos. Defaults are bundled stock photos. */
export const PHOTO_SLOTS = [
  "home_hero",
  "about",
  "cfp",
  "committees",
  "submission",
  "venue",
  "contact",
  "keynotes",
  "program",
  "registration",
] as const;

export type PhotoSlot = (typeof PHOTO_SLOTS)[number];

export const PHOTO_LABELS: Record<PhotoSlot, string> = {
  home_hero: "Home page hero",
  about: "About page banner",
  cfp: "Call for Papers page banner",
  committees: "Committees page banner",
  submission: "Submission page banner",
  venue: "Venue page banner",
  contact: "Contact page banner",
  keynotes: "Keynotes page banner",
  program: "Program page banner",
  registration: "Registration page banner",
};

const stock = (file: string) => `/images/stock/${file}.jpg`;

export const DEFAULT_PHOTOS: Record<PhotoSlot, { src: string; alt: string }> = {
  home_hero: { src: stock("audience"), alt: "Conference audience seen from behind, facing the stage" },
  about: { src: stock("speaker"), alt: "A speaker addressing a large audience" },
  cfp: { src: stock("audience"), alt: "Conference audience seen from behind, facing the stage" },
  committees: { src: stock("networking"), alt: "A group of people in a lively discussion" },
  submission: { src: stock("classroom"), alt: "A presenter speaking to a seated group in a seminar room" },
  venue: { src: stock("lecture-hall"), alt: "An empty lecture hall with projection screens" },
  contact: { src: stock("meeting"), alt: "People taking notes around a wooden table" },
  keynotes: { src: stock("stage"), alt: "A presenter on a large stage in front of a big screen" },
  program: { src: stock("planning"), alt: "A team planning with sticky notes on a wall" },
  registration: { src: stock("team"), alt: "Two people working together at a laptop" },
};

/** Slots whose stock default must be labelled "Placeholder photo" (it is not the real venue). */
export const PLACEHOLDER_SLOTS: readonly PhotoSlot[] = ["venue"];
