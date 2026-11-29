"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useSesi } from "@/components/sesi";
import { IkonMesin, IkonNota, IkonScan, IkonTambah } from "@/components/ikon";
import { IkonDompet } from "@/components/publik/ikon-laundry";
import { IlustrasiHero } from "@/components/publik/ilustrasi";
import { ChipBayar, Galat, Memuat } from "@/components/ui";
import { ALUR_STATUS, LABEL_STATUS, awalHariIni, hariIni, hariLalu, rupiah, tanggal } from "@/lib/format";

type NotaRingkas = {
  id: number;
  kode: string;
  status: (typeof ALUR_STATUS)[number] | "batal";
  status_bayar: "belum" | "lunas";
  total: number;
  estimasi_selesai: string | null;
  diperbarui_pada: string;
  dibuat_pada: string;
  pelanggan: { nama: string } | null;
};

type Data = {
  aktif: NotaRingkas[];
  masukHariIni: number;
  pesananBaru: number;
  pendapatan: number | null;
};

export default function Beranda() {
  const { supabase, profil, pemilik } = useSesi();
  const [data, setData] = useState<Data | null>(null);
  const [galat, setGalat] = useState("");

  const muat = useCallback(async () => {
    setGalat("");
    const [aktif, hari, pesanan, lap] = await Promise.all([
      supabase
        .from("nota")
        .select("id,kode,status,status_bayar,total,estimasi_selesai,diperbarui_pada,dibuat_pada,pelanggan(nama)")
        .in("status", ["diterima", "dicuci", "disetrika", "siap"])
        .order("estimasi_selesai", { ascending: true, nullsFirst: false }),
      supabase.from("nota").select("id", { count: "exact", head: true }).gte("dibuat_pada", awalHariIni()).neq("status", "batal"),
      supabase.from("pesanan").select("id", { count: "exact", head: true }).eq("status", "baru"),
      pemilik ? supabase.rpc("laporan_pendapatan", { p_dari: hariIni(), p_sampai: hariIni() }) : Promise.resolve(null),
    ]);
    const err = aktif.error ?? hari.error ?? pesanan.error ?? lap?.error;
    if (err) {
      setGalat(err.message);
      return;
    }
    setData({
      aktif: (aktif.data ?? []) as NotaRingkas[],
      masukHariIni: hari.count ?? 0,
      pesananBaru: pesanan.count ?? 0,
      pendapatan: lap ? (lap.data?.[0]?.pendapatan ?? 0) : null,
    });
  }, [supabase, pemilik]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    muat();
  }, [muat]);

  const siap = data?.aktif.filter((n) => n.status === "siap") ?? [];
  const lamaSiap = siap.filter((n) => hariLalu(n.diperbarui_pada) >= 3);
  const proses = data?.aktif.filter((n) => n.status !== "siap") ?? [];
  const telat = proses.filter((n) => n.estimasi_selesai && new Date(n.estimasi_selesai) < new Date());

  return (
    <main>
      <header className="bg-[linear-gradient(160deg,#0b4da2_0%,#083a7a_100%)] px-4 pb-6 pt-5 text-white">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="font-script text-3xl leading-none">Mecca Laundry</p>
            <p className="mt-2 text-sm opacity-90">
              Halo {profil?.nama}, {tanggal(new Date().toISOString())}
            </p>
          </div>
          <IlustrasiHero className="w-28 shrink-0" />
        </div>
        <Link
          href="/admin/nota/baru"
          className="mt-5 flex min-h-14 items-center justify-center gap-2 rounded-xl bg-white text-lg font-bold text-[#083a7a] hover:bg-[#dbe8fb]"
        >
          <IkonTambah className="size-6" />
          Buat nota baru
        </Link>
        {/* Pintasan besar untuk pekerjaan harian, supaya tidak perlu mencari di menu. */}
        <nav aria-label="Pintasan" className="mt-3 grid grid-cols-2 gap-2">
          {[
            { href: "/admin/cucian", label: "Cucian", Ikon: IkonMesin },
            { href: "/admin/nota", label: "Cari nota", Ikon: IkonNota },
            { href: "/admin/nota/scan", label: "Scan nota", Ikon: IkonScan },
            { href: "/admin/lainnya/kasir", label: "Tutup kasir", Ikon: IkonDompet },
          ].map(({ href, label, Ikon }) => (
            <Link
              key={href}
              href={href}
              className="flex min-h-14 items-center gap-2 rounded-xl border-2 border-white/40 px-3 font-bold text-white hover:bg-white/10"
            >
              <Ikon className="size-6 shrink-0" />
              {label}
            </Link>
          ))}
        </nav>
      </header>

      {galat && <Galat teks={galat} ulang={muat} />}
      {!data && !galat && <Memuat />}

      {data && (
        <div className="grid gap-4 p-4">
          {data.pesananBaru > 0 && (
            <Link href="/admin/lainnya/pesanan" className="card flex items-center justify-between gap-3 border-accent bg-accent-soft p-4 text-on-accent">
              <span>
                <span className="block font-bold">{data.pesananBaru} pesanan antar-jemput baru</span>
                <span className="text-sm">Dari website, belum diproses</span>
              </span>
              <span className="text-sm font-bold underline">Lihat</span>
            </Link>
          )}

          <section aria-labelledby="judul-siap" className="card">
            <div className="flex items-baseline justify-between gap-2 border-b border-line p-4">
              <h2 id="judul-siap" className="font-bold">
                Siap diambil
              </h2>
              <span className="text-2xl font-extrabold tabular-nums">{siap.length}</span>
            </div>
            {siap.length === 0 ? (
              <p className="p-4 text-sm text-muted">Belum ada cucian yang siap. Ubah status di menu Cucian saat cucian selesai disetrika.</p>
            ) : (
              <ul className="divide-y divide-line">
                {siap.slice(0, 6).map((n) => (
                  <li key={n.id}>
                    <Link href={`/admin/nota/${n.id}`} className="flex min-h-14 items-center gap-3 px-4 py-2 hover:bg-surface-2">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{n.pelanggan?.nama}</span>
                        <span className="text-sm text-muted">
                          {n.kode}
                          {hariLalu(n.diperbarui_pada) >= 3 && (
                            <span className="font-semibold text-danger"> · {hariLalu(n.diperbarui_pada)} hari belum diambil</span>
                          )}
                        </span>
                      </span>
                      <ChipBayar lunas={n.status_bayar === "lunas"} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {siap.length > 6 && (
              <Link href="/admin/cucian" className="block border-t border-line p-3 text-center text-sm font-semibold text-brand">
                Lihat semua {siap.length} cucian siap
              </Link>
            )}
          </section>

          <section aria-labelledby="judul-proses" className="card p-4">
            <div className="flex items-baseline justify-between">
              <h2 id="judul-proses" className="font-bold">
                Sedang dikerjakan
              </h2>
              <Link href="/admin/cucian" className="text-sm font-semibold text-brand">
                Buka Cucian
              </Link>
            </div>
            <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
              {(["diterima", "dicuci", "disetrika"] as const).map((s) => (
                <div key={s} className="rounded-lg bg-surface-2 p-2">
                  <dt className="text-xs font-semibold text-muted">{LABEL_STATUS[s]}</dt>
                  <dd className="text-xl font-extrabold tabular-nums">{proses.filter((n) => n.status === s).length}</dd>
                </div>
              ))}
            </dl>
            {telat.length > 0 && (
              <p className="mt-3 text-sm font-semibold text-danger">{telat.length} nota lewat dari perkiraan selesai.</p>
            )}
          </section>

          <section aria-labelledby="judul-hari" className="grid grid-cols-2 gap-3">
            <h2 id="judul-hari" className="sr-only">
              Hari ini
            </h2>
            <div className="card p-4">
              <p className="text-sm text-muted">Nota masuk hari ini</p>
              <p className="text-2xl font-extrabold tabular-nums">{data.masukHariIni}</p>
            </div>
            {data.pendapatan !== null ? (
              <Link href="/admin/lainnya/laporan" className="card p-4 hover:bg-surface-2">
                <p className="text-sm text-muted">Pendapatan hari ini</p>
                <p className="text-2xl font-extrabold tabular-nums">{rupiah(data.pendapatan)}</p>
              </Link>
            ) : (
              <div className="card p-4">
                <p className="text-sm text-muted">Belum diambil 3+ hari</p>
                <p className="text-2xl font-extrabold tabular-nums">{lamaSiap.length}</p>
              </div>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
