import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-url";

/** Prerendered: SITE_NOINDEX and SITE_URL are read when the site is built. */
export default function robots(): MetadataRoute.Robots {
  if (process.env.SITE_NOINDEX === "true") {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin"] },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
