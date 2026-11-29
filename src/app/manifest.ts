import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Mecca Laundry Admin",
    short_name: "Mecca Admin",
    description: "Kelola nota, cucian, dan pelanggan Mecca Laundry.",
    start_url: "/admin",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#eef3fa",
    theme_color: "#0b4da2",
    icons: [
      { src: "/ikon-192", sizes: "192x192", type: "image/png" },
      { src: "/ikon-512", sizes: "512x512", type: "image/png" },
      { src: "/ikon-512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
