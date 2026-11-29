import type { Metadata } from "next";
import { SesiProvider } from "@/components/sesi";
import { NavBawah } from "@/components/nav-bawah";
import { DaftarSW } from "@/components/daftar-sw";
import { PenerapUkuran } from "@/components/ukuran-huruf";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <SesiProvider>
      <DaftarSW />
      <PenerapUkuran />
      <div className="mx-auto min-h-dvh max-w-xl pb-[calc(4.5rem+env(safe-area-inset-bottom))]">
        {children}
      </div>
      <NavBawah />
    </SesiProvider>
  );
}
