import {
  boolean,
  char,
  date,
  datetime,
  int,
  mysqlEnum,
  mysqlTable,
  primaryKey,
  serial,
  text,
  timestamp,
  unique,
  varchar,
} from "drizzle-orm/mysql-core";
import { CATEGORIES, MODES, PERIODS } from "../lib/pricing";

// All datetimes/timestamps are stored in UTC; display conversion happens in the UI.
const ACTIVE_EDITION = 2027;
const edition = () => int("edition").notNull().default(ACTIVE_EDITION);

export const users = mysqlTable("users", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  role: mysqlEnum("role", ["admin", "editor"]).notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const settings = mysqlTable("settings", {
  id: int("id").primaryKey().default(1),
  edition: edition(),
  conferenceStartsAt: datetime("conference_starts_at"),
  conferenceEndsAt: datetime("conference_ends_at"),
  locationLine: varchar("location_line", { length: 255 }).notNull(),
  submissionUrl: varchar("submission_url", { length: 500 }),
  contactEmail: varchar("contact_email", { length: 255 }).notNull().default(""),
  ieeeStatusText: varchar("ieee_status_text", { length: 255 }).notNull(),
  // Receipts and the bank-transfer path (registration design §8–9).
  payeeLegalName: varchar("payee_legal_name", { length: 255 }),
  payeeAddress: text("payee_address"),
  payeeTaxIds: varchar("payee_tax_ids", { length: 255 }),
  bankTransferDetails: text("bank_transfer_details"),
  updatedAt: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
});

export const importantDates = mysqlTable("important_dates", {
  id: serial("id").primaryKey(),
  edition: edition(),
  label: varchar("label", { length: 160 }).notNull(),
  date: date("date", { mode: "string" }).notNull(),
  extended: boolean("extended").notNull().default(false),
  sortOrder: int("sort_order").notNull().default(0),
});

export const committeeMembers = mysqlTable("committee_members", {
  id: serial("id").primaryKey(),
  edition: edition(),
  group: mysqlEnum("group", [
    "general_chair",
    "tpc_chair",
    "organizing",
    "advisory",
    "publication_chair",
    "program_committee",
  ]).notNull(),
  name: varchar("name", { length: 160 }).notNull(),
  title: varchar("title", { length: 160 }).notNull(),
  affiliation: varchar("affiliation", { length: 255 }).notNull(),
  country: varchar("country", { length: 120 }).notNull(),
  photoPath: varchar("photo_path", { length: 255 }),
  photoAlt: varchar("photo_alt", { length: 255 }),
  sortOrder: int("sort_order").notNull().default(0),
});

export const keynotes = mysqlTable("keynotes", {
  id: serial("id").primaryKey(),
  edition: edition(),
  name: varchar("name", { length: 160 }).notNull(),
  affiliation: varchar("affiliation", { length: 255 }).notNull(),
  talkTitle: varchar("talk_title", { length: 255 }).notNull(),
  // UTC; null while the time is still to be announced.
  startsAt: datetime("starts_at"),
  endsAt: datetime("ends_at"),
  bio: text("bio"),
  abstract: text("abstract"),
  photoPath: varchar("photo_path", { length: 255 }),
  photoAlt: varchar("photo_alt", { length: 255 }),
  sortOrder: int("sort_order").notNull().default(0),
});

export const sponsorTiers = mysqlTable("sponsor_tiers", {
  id: serial("id").primaryKey(),
  edition: edition(),
  name: mysqlEnum("name", ["platinum", "gold", "silver"]).notNull(),
  benefits: text("benefits").notNull(),
  priceText: varchar("price_text", { length: 120 }),
});

export const sponsors = mysqlTable("sponsors", {
  id: serial("id").primaryKey(),
  edition: edition(),
  tier: mysqlEnum("tier", ["platinum", "gold", "silver"]).notNull(),
  name: varchar("name", { length: 160 }).notNull(),
  url: varchar("url", { length: 500 }),
  logoPath: varchar("logo_path", { length: 255 }).notNull(),
  logoAlt: varchar("logo_alt", { length: 255 }).notNull(),
  sortOrder: int("sort_order").notNull().default(0),
});

export const contactMessages = mysqlTable("contact_messages", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 160 }).notNull(),
  email: varchar("email", { length: 255 }).notNull(),
  subject: varchar("subject", { length: 200 }).notNull(),
  message: text("message").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  readAt: datetime("read_at"),
});

/** Organizer-uploaded replacements for the bundled stock photos (src/lib/photos.ts). */
export const sitePhotos = mysqlTable(
  "site_photos",
  {
    edition: edition(),
    slot: varchar("slot", { length: 40 }).notNull(),
    path: varchar("path", { length: 255 }).notNull(),
    alt: varchar("alt", { length: 255 }).notNull(),
    updatedAt: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
  },
  (t) => [primaryKey({ columns: [t.edition, t.slot] })],
);

/** In-person prices; virtual = price minus registration_config.virtual_discount_cents. */
export const registrationPrices = mysqlTable(
  "registration_prices",
  {
    edition: edition(),
    category: mysqlEnum("category", CATEGORIES).notNull(),
    period: mysqlEnum("period", PERIODS).notNull(),
    amountCents: int("amount_cents").notNull(),
  },
  (t) => [primaryKey({ columns: [t.edition, t.category, t.period] })],
);

export const registrationConfig = mysqlTable("registration_config", {
  edition: int("edition").primaryKey(),
  virtualDiscountCents: int("virtual_discount_cents").notNull(),
  extraPaperFeeCents: int("extra_paper_fee_cents").notNull(),
  extraPageFeeCents: int("extra_page_fee_cents").notNull(),
  earlyBirdEndsAt: datetime("early_bird_ends_at").notNull(),
  opensAt: datetime("opens_at").notNull(),
  closesAt: datetime("closes_at").notNull(),
  inPersonClosed: boolean("in_person_closed").notNull().default(false),
  registrationClosed: boolean("registration_closed").notNull().default(false),
});

/** Accepted papers, imported from CMT. */
export const papers = mysqlTable(
  "papers",
  {
    id: serial("id").primaryKey(),
    edition: edition(),
    paperId: varchar("paper_id", { length: 40 }).notNull(),
    title: varchar("title", { length: 500 }).notNull(),
    authors: text("authors").notNull(),
    authorEmails: text("author_emails").notNull(),
    track: varchar("track", { length: 255 }),
  },
  (t) => [unique("papers_edition_paper_id").on(t.edition, t.paperId)],
);

export const REGISTRATION_STATUSES = [
  "pending",
  "paid",
  "paid_offline",
  "partially_refunded",
  "refunded",
  "cancelled",
] as const;

export const registrations = mysqlTable("registrations", {
  id: serial("id").primaryKey(),
  edition: edition(),
  // Set from the id right after insert (CP27-0001); unique once set.
  regNo: varchar("reg_no", { length: 20 }).unique(),
  status: mysqlEnum("status", REGISTRATION_STATUSES).notNull().default("pending"),
  paymentMethod: mysqlEnum("payment_method", ["paypal", "bank_transfer"]).notNull(),
  category: mysqlEnum("category", CATEGORIES).notNull(),
  mode: mysqlEnum("mode", MODES).notNull(),
  fullName: varchar("full_name", { length: 160 }).notNull(),
  email: varchar("email", { length: 255 }).notNull(),
  affiliation: varchar("affiliation", { length: 255 }).notNull(),
  jobTitle: varchar("job_title", { length: 160 }),
  country: varchar("country", { length: 120 }).notNull(),
  phone: varchar("phone", { length: 40 }),
  ieeeMemberNo: varchar("ieee_member_no", { length: 40 }),
  studentInstitution: varchar("student_institution", { length: 255 }),
  studentId: varchar("student_id", { length: 80 }),
  dietary: varchar("dietary", { length: 500 }),
  accessibility: varchar("accessibility", { length: 500 }),
  needsVisa: boolean("needs_visa").notNull().default(false),
  baseCents: int("base_cents").notNull(),
  discountCents: int("discount_cents").notNull(),
  extraPapersCents: int("extra_papers_cents").notNull(),
  extraPagesCents: int("extra_pages_cents").notNull(),
  amountCents: int("amount_cents").notNull(),
  currency: varchar("currency", { length: 3 }).notNull().default("USD"),
  paypalOrderId: varchar("paypal_order_id", { length: 64 }).unique(),
  paypalCaptureId: varchar("paypal_capture_id", { length: 64 }),
  payerEmail: varchar("payer_email", { length: 255 }),
  paidAt: datetime("paid_at"),
  refundedCents: int("refunded_cents").notNull().default(0),
  refundedAt: datetime("refunded_at"),
  reviewNote: varchar("review_note", { length: 500 }),
  accessTokenHash: char("access_token_hash", { length: 64 }).notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const registrationPapers = mysqlTable(
  "registration_papers",
  {
    registrationId: int("registration_id").notNull(),
    paperRowId: int("paper_row_id").notNull(),
    extraPages: int("extra_pages").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.registrationId, t.paperRowId] })],
);

export const visaRequests = mysqlTable("visa_requests", {
  id: serial("id").primaryKey(),
  registrationId: int("registration_id").notNull().unique(),
  passportName: varchar("passport_name", { length: 160 }).notNull(),
  nationality: varchar("nationality", { length: 120 }).notNull(),
  passportNumber: varchar("passport_number", { length: 40 }).notNull(),
  dateOfBirth: date("date_of_birth", { mode: "string" }).notNull(),
  paperRef: varchar("paper_ref", { length: 255 }),
  embassy: varchar("embassy", { length: 255 }).notNull(),
  status: mysqlEnum("status", ["requested", "letter_sent"]).notNull().default("requested"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/** Raw PayPal webhook log; the event id makes replays no-ops. */
export const paymentEvents = mysqlTable("payment_events", {
  eventId: varchar("event_id", { length: 64 }).primaryKey(),
  eventType: varchar("event_type", { length: 80 }).notNull(),
  resourceId: varchar("resource_id", { length: 64 }),
  payload: text("payload").notNull(),
  receivedAt: timestamp("received_at").notNull().defaultNow(),
});

export type Settings = typeof settings.$inferSelect;
export type User = typeof users.$inferSelect;
export type ImportantDate = typeof importantDates.$inferSelect;
export type CommitteeMember = typeof committeeMembers.$inferSelect;
export type Keynote = typeof keynotes.$inferSelect;
export type SponsorTier = typeof sponsorTiers.$inferSelect;
export type Sponsor = typeof sponsors.$inferSelect;
export type ContactMessage = typeof contactMessages.$inferSelect;
export type RegistrationPriceRow = typeof registrationPrices.$inferSelect;
export type RegistrationConfigRow = typeof registrationConfig.$inferSelect;
export type Paper = typeof papers.$inferSelect;
export type Registration = typeof registrations.$inferSelect;
export type RegistrationPaper = typeof registrationPapers.$inferSelect;
export type VisaRequest = typeof visaRequests.$inferSelect;
export type RegistrationStatus = (typeof REGISTRATION_STATUSES)[number];
