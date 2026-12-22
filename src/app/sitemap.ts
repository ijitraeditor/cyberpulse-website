import type { MetadataRoute } from "next";
// Relative import: the e2e spec loads this file outside Next's path aliases.
import { siteUrl } from "../lib/site-url";

const ROUTES = [
  "/",
  "/about",
  "/call-for-papers",
  "/submission",
  "/committees",
  "/venue",
  "/contact",
  "/registration",
  "/program",
  "/keynotes",
  "/privacy",
  "/terms",
];

export default function sitemap(): MetadataRoute.Sitemap {
  return ROUTES.map((route) => ({ url: `${siteUrl()}${route}` }));
}
