import type { MetadataRoute } from "next";
import { situsUrl } from "@/lib/publik";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/masuk", "/n/"] },
    sitemap: `${situsUrl()}/sitemap.xml`,
  };
}
