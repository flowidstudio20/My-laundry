"use client";

import Link from "next/link";
import { useSesi } from "@/components/sesi";
import { Kepala } from "@/components/ui";
import { PilihUkuran } from "@/components/ukuran-huruf";
import { IkonCetak, IkonGrafik, IkonNota, IkonOrang, IkonTag, IkonToko } from "@/components/ikon";
import { IkonDompet, IkonMotor } from "@/components/publik/ikon-laundry";

export default function Lainnya() {
  const { supabase, profil, pemilik } = useSesi();
  const menu = [
    { href: "/admin/lainnya/kasir", judul: "Tutup kasir", ket: "Cocokkan uang di laci setiap malam", Ikon: IkonDompet },
    { href: "/admin/lainnya/pengeluaran", judul: "Pengeluaran", ket: "Catat belanja deterjen, plastik, listrik", Ikon: IkonNota },
    { href: "/admin/lainnya/pesanan", judul: "Pesanan antar-jemput", ket: "Pesanan dari website", Ikon: IkonMotor },
    { href: "/admin/lainnya/printer", judul: "Printer", ket: "Sambungkan RPP02N dan tes cetak", Ikon: IkonCetak },
    ...(pemilik
      ? [
          { href: "/admin/lainnya/laporan", judul: "Laporan & laba", ket: "Uang masuk, pengeluaran, laba bersih", Ikon: IkonGrafik },
          { href: "/admin/lainnya/layanan", judul: "Layanan & harga", ket: "Tambah dan ubah harga", Ikon: IkonTag },
          { href: "/admin/lainnya/akun", judul: "Akun karyawan", ket: "Tambah akun, ganti kata sandi, aktif atau nonaktif", Ikon: IkonOrang },
          { href: "/admin/lainnya/pengaturan", judul: "Pengaturan toko", ket: "Alamat, jam buka, stempel, template WA", Ikon: IkonToko },
        ]
      : []),
  ];

  return (
    <main>
      <Kepala judul="Lainnya" />
      <div className="grid gap-4 p-4">
        <section className="card flex items-center gap-3 p-4" aria-label="Akun saya">
          <span className="grid size-12 place-items-center rounded-full bg-brand text-lg font-bold text-on-brand" aria-hidden>
            {profil?.nama.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-bold">{profil?.nama}</p>
            <p className="text-sm text-muted">{pemilik ? "Pemilik" : "Karyawan"}</p>
          </div>
        </section>

        <PilihUkuran />

        <nav aria-label="Menu lainnya" className="card">
          <ul className="divide-y divide-line">
            {menu.map((m) => (
              <li key={m.href}>
                <Link href={m.href} className="flex min-h-16 items-center justify-between gap-3 px-4 py-3 hover:bg-surface-2">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
                    <m.Ikon className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{m.judul}</span>
                    <span className="text-sm text-muted">{m.ket}</span>
                  </span>
                  <span aria-hidden className="text-xl text-muted">
                    ›
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <button className="btn-line" onClick={() => supabase.auth.signOut()}>
          Keluar dari akun
        </button>
      </div>
    </main>
  );
}
