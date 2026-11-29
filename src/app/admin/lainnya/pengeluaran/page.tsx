"use client";

import { useCallback, useEffect, useState } from "react";
import { useSesi } from "@/components/sesi";
import { Galat, Kepala, Kosong, Memuat, Toast } from "@/components/ui";
import { LABEL_METODE, hariIni, pesanError, rupiah, tanggal } from "@/lib/format";
import { KATEGORI_PENGELUARAN, RENTANG, batasRentang, isoTanggal, type Rentang } from "@/lib/kasir";
import type { Enums, Tables } from "@/lib/supabase/database.types";

type Pengeluaran = Tables<"pengeluaran">;
type Pesan = { jenis: "ok" | "galat"; teks: string } | null;

export default function HalamanPengeluaran() {
  const { supabase, pemilik } = useSesi();
  const [r, setR] = useState<Rentang>(pemilik ? "bulan" : "hari");
  const [data, setData] = useState<Pengeluaran[] | null>(null);
  const [nama, setNama] = useState<Record<string, string>>({});
  const [galat, setGalat] = useState("");
  const [toast, setToast] = useState<Pesan>(null);

  const muat = useCallback(async () => {
    setData(null);
    const [dari, sampai] = batasRentang(r);
    const [e, p] = await Promise.all([
      supabase.from("pengeluaran").select("*").gte("tanggal", dari).lte("tanggal", sampai).order("tanggal", { ascending: false }).order("id", { ascending: false }),
      supabase.from("profil").select("id,nama"),
    ]);
    if (e.error) return setGalat(e.error.message);
    setGalat("");
    setData(e.data);
    setNama(Object.fromEntries((p.data ?? []).map((x) => [x.id, x.nama])));
  }, [r, supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    muat();
  }, [muat]);

  async function hapus(e: Pengeluaran) {
    if (!confirm(`Hapus pengeluaran ${e.kategori} ${rupiah(e.jumlah)}? Tidak bisa dibatalkan.`)) return;
    const { error } = await supabase.from("pengeluaran").delete().eq("id", e.id);
    if (error) return setToast({ jenis: "galat", teks: pesanError(error) });
    setToast({ jenis: "ok", teks: "Pengeluaran dihapus" });
    muat();
  }

  const total = (data ?? []).reduce((s, e) => s + e.jumlah, 0);
  const perKategori = Object.entries(
    (data ?? []).reduce<Record<string, number>>((a, e) => ({ ...a, [e.kategori]: (a[e.kategori] ?? 0) + e.jumlah }), {}),
  ).sort((a, b) => b[1] - a[1]);
  const puncak = perKategori[0]?.[1] ?? 1;

  return (
    <main className="pb-6">
      <Kepala judul="Pengeluaran" kembali="/admin/lainnya" />
      <div className="grid gap-4 p-4">
        <FormPengeluaran
          selesai={(teks) => {
            setToast({ jenis: "ok", teks });
            muat();
          }}
        />

        {pemilik ? (
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4" role="group" aria-label="Pilih rentang">
            {RENTANG.map((x) => (
              <button key={x.k} aria-pressed={r === x.k} onClick={() => setR(x.k)} className={`${r === x.k ? "btn-primary" : "btn-line"} min-h-10 shrink-0 text-sm`}>
                {x.label}
              </button>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted">Kamu melihat pengeluaran yang kamu catat hari ini.</p>
        )}

        {galat && <Galat teks={galat} ulang={muat} />}
        {!data && !galat && <Memuat />}
        {data && data.length === 0 && (
          <Kosong judul="Belum ada pengeluaran" teks="Catat setiap belanja deterjen, plastik, listrik, atau bensin supaya laba bisa dihitung." />
        )}
        {data && data.length > 0 && (
          <>
            <section className="card p-4" aria-label="Ringkasan">
              <p className="text-sm text-muted">Total pengeluaran</p>
              <p className="text-3xl font-extrabold tabular-nums">{rupiah(total)}</p>
              <ul className="mt-3 grid gap-2">
                {perKategori.map(([k, v]) => (
                  <li key={k} className="grid gap-1">
                    <div className="flex justify-between text-sm">
                      <span>{k}</span>
                      <span className="font-semibold tabular-nums">{rupiah(v)}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-surface-2" aria-hidden>
                      <div className="h-full rounded-full bg-brand" style={{ width: `${(v / puncak) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            <section className="card" aria-labelledby="h-daftar">
              <h2 id="h-daftar" className="border-b border-line p-4 font-bold">Rincian</h2>
              <ul className="divide-y divide-line">
                {data.map((e) => (
                  <li key={e.id} className="flex items-center gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{e.kategori}</p>
                      <p className="text-sm text-muted">
                        {tanggal(isoTanggal(e.tanggal))} · {LABEL_METODE[e.metode_bayar]}
                        {e.dibuat_oleh && nama[e.dibuat_oleh] ? ` · ${nama[e.dibuat_oleh]}` : ""}
                      </p>
                      {e.keterangan && <p className="text-sm">{e.keterangan}</p>}
                    </div>
                    <span className="shrink-0 font-bold tabular-nums">{rupiah(e.jumlah)}</span>
                    {pemilik && (
                      <button className="btn-line min-h-11 shrink-0 px-3 text-sm" onClick={() => hapus(e)} aria-label={`Hapus pengeluaran ${e.kategori} ${rupiah(e.jumlah)}`}>
                        Hapus
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
      </div>
      <Toast pesan={toast} tutup={() => setToast(null)} />
    </main>
  );
}

function FormPengeluaran({ selesai }: { selesai: (pesan: string) => void }) {
  const { supabase, pemilik } = useSesi();
  const [kategori, setKategori] = useState<string>(KATEGORI_PENGELUARAN[0]);
  const [jumlah, setJumlah] = useState("");
  const [metode, setMetode] = useState<Enums<"metode_bayar">>("tunai");
  const [keterangan, setKeterangan] = useState("");
  const [tgl, setTgl] = useState(hariIni());
  const [galat, setGalat] = useState("");
  const [proses, setProses] = useState(false);

  async function simpan(e: React.FormEvent) {
    e.preventDefault();
    setGalat("");
    const n = Number(jumlah);
    if (!n) return setGalat("Isi jumlah uang yang keluar.");
    setProses(true);
    const { error } = await supabase.from("pengeluaran").insert({
      kategori,
      jumlah: n,
      metode_bayar: metode,
      keterangan: keterangan.trim(),
      ...(pemilik ? { tanggal: tgl } : {}),
    });
    setProses(false);
    if (error) return setGalat(pesanError(error));
    setJumlah("");
    setKeterangan("");
    selesai(`Pengeluaran ${rupiah(n)} dicatat`);
  }

  return (
    <form onSubmit={simpan} className="card grid gap-4 p-4" noValidate>
      <p className="font-bold">Catat pengeluaran</p>
      <fieldset>
        <legend className="label">Untuk apa?</legend>
        <div className="flex flex-wrap gap-2">
          {KATEGORI_PENGELUARAN.map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={kategori === k}
              onClick={() => setKategori(k)}
              className={`min-h-10 rounded-lg border px-3 text-sm font-semibold ${kategori === k ? "border-brand bg-brand text-on-brand" : "border-line bg-surface hover:bg-surface-2"}`}
            >
              {k}
            </button>
          ))}
        </div>
      </fieldset>
      <div className={`grid gap-3 ${pemilik ? "grid-cols-2" : ""}`}>
        <div>
          <label htmlFor="jumlah" className="label">Jumlah (Rp)</label>
          <input id="jumlah" inputMode="numeric" className="field tabular-nums" value={jumlah} onChange={(e) => setJumlah(e.target.value.replace(/\D/g, ""))} placeholder="25000" />
        </div>
        {pemilik && (
          <div>
            <label htmlFor="tgl" className="label">Tanggal</label>
            <input id="tgl" type="date" className="field" value={tgl} max={hariIni()} onChange={(e) => setTgl(e.target.value)} />
          </div>
        )}
      </div>
      <fieldset>
        <legend className="label">Dibayar pakai</legend>
        <div className="grid grid-cols-3 gap-2">
          {(Object.keys(LABEL_METODE) as Enums<"metode_bayar">[]).map((m) => (
            <button key={m} type="button" aria-pressed={metode === m} onClick={() => setMetode(m)} className={metode === m ? "btn-primary" : "btn-line"}>
              {LABEL_METODE[m]}
            </button>
          ))}
        </div>
        {metode === "tunai" && <p className="mt-1 text-xs text-muted">Uang tunai dari laci mengurangi hitungan tutup kasir.</p>}
      </fieldset>
      <div>
        <label htmlFor="ket" className="label">Keterangan</label>
        <input id="ket" className="field" value={keterangan} onChange={(e) => setKeterangan(e.target.value)} placeholder="Misal: 2 jerigen deterjen" maxLength={200} />
      </div>
      {galat && <p role="alert" className="text-sm font-semibold text-danger">{galat}</p>}
      <button className="btn-primary" disabled={proses}>{proses ? "Menyimpan..." : "Simpan pengeluaran"}</button>
    </form>
  );
}
