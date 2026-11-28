import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Search result pages are thin/duplicate content; keep them out of the index.
        disallow: ["/search"],
      },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
