"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useSesi } from "@/components/sesi";
import { KhususPemilik } from "@/components/khusus-pemilik";
import { Galat, Kepala, Memuat } from "@/components/ui";
import { rupiah, tanggal } from "@/lib/format";
import { RENTANG, batasRentang, isoTanggal, type Rentang } from "@/lib/kasir";

type Hari = { tanggal: string; masuk: number; keluar: number };
type Nota = { jumlah: number; belum: number };

export default function Halaman() {
  return (
    <KhususPemilik judul="Laporan">
      <Laporan />
    </KhususPemilik>
  );
}

function Laporan() {
  const { supabase } = useSesi();
  const [r, setR] = useState<Rentang>("bulan");
  const [hari, setHari] = useState<Hari[] | null>(null);
  const [nota, setNota] = useState<Nota | null>(null);
  const [galat, setGalat] = useState("");

  const muat = useCallback(async () => {
    setHari(null);
    const [dari, sampai] = batasRentang(r);
    const [laba, pend] = await Promise.all([
      supabase.rpc("laporan_laba", { p_dari: dari, p_sampai: sampai }),
      supabase.rpc("laporan_pendapatan", { p_dari: dari, p_sampai: sampai }),
    ]);
    const err = laba.error ?? pend.error;
    if (err) return setGalat(err.message);
    setGalat("");
    setHari((laba.data ?? []).map((x) => ({ tanggal: x.tanggal, masuk: Number(x.masuk), keluar: Number(x.keluar) })));
    setNota(
      (pend.data ?? []).reduce((a, b) => ({ jumlah: a.jumlah + Number(b.jumlah_nota), belum: a.belum + Number(b.belum_dibayar) }), { jumlah: 0, belum: 0 }),
    );
  }, [r, supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    muat();
  }, [muat]);

  const masuk = (hari ?? []).reduce((s, h) => s + h.masuk, 0);
  const keluar = (hari ?? []).reduce((s, h) => s + h.keluar, 0);
  const laba = masuk - keluar;
  const puncak = Math.max(1, ...(hari ?? []).map((h) => Math.max(h.masuk, h.keluar)));

  return (
    <main className="pb-6">
      <Kepala judul="Laporan & laba" kembali="/admin/lainnya" />
      <div className="flex gap-2 overflow-x-auto p-4 pb-0" role="group" aria-label="Pilih rentang">
        {RENTANG.map((x) => (
          <button key={x.k} aria-pressed={r === x.k} onClick={() => setR(x.k)} className={`${r === x.k ? "btn-primary" : "btn-line"} min-h-10 shrink-0 text-sm`}>
            {x.label}
          </button>
        ))}
      </div>
      {galat && <Galat teks={galat} ulang={muat} />}
      {!hari && !galat && <Memuat />}
      {hari && nota && (
        <div className="grid gap-4 p-4">
          <section className="card p-4" aria-label="Laba">
            <p className="text-sm text-muted">Laba bersih</p>
            <p className={`text-3xl font-extrabold tabular-nums ${laba < 0 ? "text-danger" : ""}`}>
              {laba < 0 ? "-" : ""}
              {rupiah(Math.abs(laba))}
            </p>
            <dl className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-lg bg-brand-soft p-2">
                <dt className="text-xs text-brand-strong">Uang masuk</dt>
                <dd className="text-lg font-bold tabular-nums">{rupiah(masuk)}</dd>
              </div>
              <div className="rounded-lg bg-surface-2 p-2">
                <dt className="text-xs text-muted">Pengeluaran</dt>
                <dd className="text-lg font-bold tabular-nums">{rupiah(keluar)}</dd>
              </div>
            </dl>
            <Link href="/admin/lainnya/pengeluaran" className="mt-2 inline-block text-sm font-semibold text-brand underline">
              Lihat rincian pengeluaran
            </Link>
            <p className="mt-3 text-xs text-muted">Uang masuk dihitung dari nota yang lunas pada rentang ini, menurut tanggal bayar. Nota batal tidak dihitung.</p>
          </section>

          <section className="grid grid-cols-2 gap-3" aria-label="Nota">
            <div className="card p-4">
              <p className="text-sm text-muted">Nota dibuat</p>
              <p className="text-2xl font-extrabold tabular-nums">{nota.jumlah}</p>
            </div>
            <div className="card bg-accent-soft p-4 text-on-accent">
              <p className="text-sm">Belum dibayar</p>
              <p className="text-2xl font-extrabold tabular-nums">{rupiah(nota.belum)}</p>
            </div>
          </section>

          {hari.length === 0 ? (
            <p className="rounded-lg border border-dashed border-line p-6 text-center text-sm text-muted">Belum ada uang masuk atau pengeluaran pada rentang ini.</p>
          ) : (
            <section className="card" aria-labelledby="h-harian">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line p-4">
                <h2 id="h-harian" className="font-bold">Per hari</h2>
                <p className="flex gap-3 text-xs text-muted" aria-hidden>
                  <span className="flex items-center gap-1"><span className="size-2.5 rounded-sm bg-brand" />Masuk</span>
                  <span className="flex items-center gap-1"><span className="size-2.5 rounded-sm bg-accent" />Keluar</span>
                </p>
              </div>
              <ul className="divide-y divide-line">
                {[...hari].reverse().map((h) => (
                  <li key={h.tanggal} className="grid gap-1.5 px-4 py-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-semibold">{tanggal(isoTanggal(h.tanggal))}</span>
                      <span className={`font-bold tabular-nums ${h.masuk - h.keluar < 0 ? "text-danger" : ""}`}>
                        {h.masuk - h.keluar < 0 ? "-" : ""}
                        {rupiah(Math.abs(h.masuk - h.keluar))}
                      </span>
                    </div>
                    <div className="grid gap-1" aria-hidden>
                      <span className="h-2 rounded-full bg-brand" style={{ width: `${(h.masuk / puncak) * 100}%` }} />
                      <span className="h-2 rounded-full bg-accent" style={{ width: `${(h.keluar / puncak) * 100}%` }} />
                    </div>
                    <span className="text-xs text-muted tabular-nums">
                      Masuk {rupiah(h.masuk)} · keluar {rupiah(h.keluar)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </main>
  );
}
