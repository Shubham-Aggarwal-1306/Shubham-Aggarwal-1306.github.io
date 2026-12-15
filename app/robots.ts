import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Every crawler, AI crawlers included, may read the site and its Markdown
// copies. The radio's API and the internal route behind the copies stay out.
const DISALLOW = ["/api/", "/md/"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: DISALLOW }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
