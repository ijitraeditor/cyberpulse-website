import {
  boolean,
  date,
  datetime,
  int,
  mysqlEnum,
  mysqlTable,
  primaryKey,
  serial,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/mysql-core";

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

export type Settings = typeof settings.$inferSelect;
export type User = typeof users.$inferSelect;
export type ImportantDate = typeof importantDates.$inferSelect;
export type CommitteeMember = typeof committeeMembers.$inferSelect;
export type Keynote = typeof keynotes.$inferSelect;
export type SponsorTier = typeof sponsorTiers.$inferSelect;
export type Sponsor = typeof sponsors.$inferSelect;
export type ContactMessage = typeof contactMessages.$inferSelect;
