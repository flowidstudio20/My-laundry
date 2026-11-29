import type { MetadataRoute } from "next";
import { situsUrl } from "@/lib/publik";

export default function sitemap(): MetadataRoute.Sitemap {
  const url = situsUrl();
  return [
    { url, changeFrequency: "weekly", priority: 1 },
    { url: `${url}/pesan`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${url}/cek`, changeFrequency: "monthly", priority: 0.6 },
  ];
}
