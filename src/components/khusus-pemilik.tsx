"use client";

import { useSesi } from "./sesi";
import { Kepala } from "./ui";

export function KhususPemilik({ judul, children }: { judul: string; children: React.ReactNode }) {
  const { pemilik } = useSesi();
  if (pemilik) return <>{children}</>;
  return (
    <main>
      <Kepala judul={judul} kembali="/admin/lainnya" />
      <p className="m-4 rounded-lg bg-surface-2 p-4 text-sm">Halaman ini khusus untuk pemilik toko.</p>
    </main>
  );
}
