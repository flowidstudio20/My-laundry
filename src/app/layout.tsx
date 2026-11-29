import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Yellowtail } from "next/font/google";
import "./globals.css";
import { situsUrl } from "@/lib/publik";

// Plus Jakarta Sans: huruf buatan desainer Jakarta, angka jelas untuk harga dan nota.
const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
});

// Huruf sambung untuk tulisan "Mecca Laundry", mengikuti gaya spanduk toko.
const script = Yellowtail({
  variable: "--font-script",
  weight: "400",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(situsUrl()),
  title: {
    default: "Mecca Laundry",
    template: "%s · Mecca Laundry",
  },
  description: "Laundry kiloan dan satuan di Rimba Panjang, Kampar.",
  appleWebApp: { capable: true, title: "Mecca Admin", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#0b4da2",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${jakarta.variable} ${script.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}
