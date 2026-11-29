"use client";

import { useCallback, useEffect, useState } from "react";
import { useSesi } from "@/components/sesi";
import { Galat, Kepala, Memuat, Toast } from "@/components/ui";
import { LABEL_METODE, hariIni, jam, pesanError, rupiah, tanggal } from "@/lib/format";
import { isoTanggal } from "@/lib/kasir";
import type { Database, Enums, Tables } from "@/lib/supabase/database.types";

type Rekap = Database["public"]["Functions"]["rekap_kasir"]["Returns"][number];
type Pesan = { jenis: "ok" | "galat"; teks: string } | null;
const METODE: Enums<"metode_bayar">[] = ["tunai", "qris", "transfer"];

export default function TutupKasir() {
  const { supabase, pemilik, profil } = useSesi();
  const [tgl, setTgl] = useState(hariIni());
  const [rekap, setRekap] = useState<Rekap[] | null>(null);
  const [keluarTunai, setKeluarTunai] = useState(0);
  const [riwayat, setRiwayat] = useState<Tables<"tutup_kasir">[]>([]);
  const [nama, setNama] = useState<Record<string, string>>({});
  const [galat, setGalat] = useState("");
  const [modal, setModal] = useState("");
  const [dihitung, setDihitung] = useState("");
  const [catatan, setCatatan] = useState("");
  const [proses, setProses] = useState(false);
  const [toast, setToast] = useState<Pesan>(null);

  const muat = useCallback(async () => {
    setRekap(null);
    const [r, e, t, p] = await Promise.all([
      supabase.rpc("rekap_kasir", { p_tanggal: tgl }),
      supabase.from("pengeluaran").select("jumlah").eq("tanggal", tgl).eq("metode_bayar", "tunai"),
      supabase.from("tutup_kasir").select("*").eq("tanggal", tgl).order("dibuat_pada", { ascending: false }),
      supabase.from("profil").select("id,nama"),
    ]);
    const err = r.error ?? e.error ?? t.error;
    if (err) return setGalat(err.message);
    setGalat("");
    setRekap(r.data ?? []);
    setKeluarTunai((e.data ?? []).reduce((s, x) => s + x.jumlah, 0));
    setRiwayat(t.data ?? []);
    setNama(Object.fromEntries((p.data ?? []).map((x) => [x.id, x.nama])));
  }, [supabase, tgl]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    muat();
  }, [muat]);

  const perMetode = (m: Enums<"metode_bayar">) => (rekap ?? []).filter((x) => x.metode === m).reduce((s, x) => s + Number(x.total), 0);
  const notaPerMetode = (m: Enums<"metode_bayar">) => (rekap ?? []).filter((x) => x.metode === m).reduce((s, x) => s + Number(x.jumlah_nota), 0);
  const totalMasuk = METODE.reduce((s, m) => s + perMetode(m), 0);
  const tunaiMasuk = perMetode("tunai");
  const seharusnya = (Number(modal) || 0) + tunaiMasuk - keluarTunai;
  const selisih = dihitung === "" ? null : Number(dihitung) - seharusnya;

  const penerima = Object.values(
    (rekap ?? []).reduce<Record<string, { nama: string; total: number; tunai: number; nota: number }>>((a, x) => {
      const k = x.penerima ?? "-";
      const b = a[k] ?? { nama: x.nama, total: 0, tunai: 0, nota: 0 };
      b.total += Number(x.total);
      b.nota += Number(x.jumlah_nota);
      if (x.metode === "tunai") b.tunai += Number(x.total);
      return { ...a, [k]: b };
    }, {}),
  );

  async function simpan(e: React.FormEvent) {
    e.preventDefault();
    if (dihitung === "") return setToast({ jenis: "galat", teks: "Isi jumlah uang tunai yang ada di laci." });
    setProses(true);
    const { data, error } = await supabase.rpc("simpan_tutup_kasir", {
      p_tanggal: tgl,
      p_modal: Number(modal) || 0,
      p_dihitung: Number(dihitung),
      p_catatan: catatan.trim(),
    });
    setProses(false);
    if (error) return setToast({ jenis: "galat", teks: pesanError(error) });
    const s = data?.selisih ?? 0;
    setToast({ jenis: "ok", teks: s === 0 ? "Tutup kasir disimpan. Uang pas." : `Tutup kasir disimpan. ${s < 0 ? "Kurang" : "Lebih"} ${rupiah(Math.abs(s))}.` });
    setDihitung("");
    setCatatan("");
    muat();
  }

  return (
    <main className="pb-6">
      <Kepala judul="Tutup kasir" kembali="/admin/lainnya" />
      <div className="grid gap-4 p-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm text-muted">{pemilik ? "Semua uang masuk" : `Uang yang diterima ${profil?.nama}`}</p>
            <p className="text-lg font-bold">{tanggal(isoTanggal(tgl))}</p>
          </div>
          {pemilik && (
            <div>
              <label htmlFor="tgl" className="label">Tanggal</label>
              <input id="tgl" type="date" className="field" value={tgl} max={hariIni()} onChange={(e) => e.target.value && setTgl(e.target.value)} />
            </div>
          )}
        </div>

        {galat && <Galat teks={galat} ulang={muat} />}
        {!rekap && !galat && <Memuat />}
        {rekap && (
          <>
            <section className="card p-4" aria-labelledby="h-masuk">
              <h2 id="h-masuk" className="text-sm text-muted">Uang masuk dari nota lunas</h2>
              <p className="text-3xl font-extrabold tabular-nums">{rupiah(totalMasuk)}</p>
              <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
                {METODE.map((m) => (
                  <div key={m} className={`rounded-lg p-2 ${m === "tunai" ? "bg-brand-soft" : "bg-surface-2"}`}>
                    <dt className="text-xs font-semibold text-muted">{LABEL_METODE[m]}</dt>
                    <dd className="font-bold tabular-nums">{rupiah(perMetode(m))}</dd>
                    <dd className="text-xs text-muted">{notaPerMetode(m)} nota</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-3 text-xs text-muted">Dihitung dari waktu nota ditandai lunas, bukan waktu nota dibuat.</p>
            </section>

            {pemilik && penerima.length > 0 && (
              <section className="card" aria-labelledby="h-penerima">
                <h2 id="h-penerima" className="border-b border-line p-4 font-bold">Diterima oleh</h2>
                <ul className="divide-y divide-line">
                  {penerima.map((p) => (
                    <li key={p.nama} className="flex items-center justify-between gap-3 px-4 py-3">
                      <span>
                        <span className="block font-semibold">{p.nama}</span>
                        <span className="text-sm text-muted">{p.nota} nota · tunai {rupiah(p.tunai)}</span>
                      </span>
                      <span className="font-bold tabular-nums">{rupiah(p.total)}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <form onSubmit={simpan} className="card grid gap-4 border-brand p-4" noValidate>
              <h2 className="font-bold">Hitung uang di laci</h2>
              <div>
                <label htmlFor="modal" className="label">Modal awal (uang kembalian pagi)</label>
                <input id="modal" inputMode="numeric" className="field tabular-nums" value={modal} onChange={(e) => setModal(e.target.value.replace(/\D/g, ""))} placeholder="0" />
              </div>
              <dl className="grid gap-1 rounded-lg bg-surface-2 p-3 text-sm">
                <div className="flex justify-between"><dt>Modal awal</dt><dd className="tabular-nums">{rupiah(Number(modal) || 0)}</dd></div>
                <div className="flex justify-between"><dt>Tunai masuk</dt><dd className="tabular-nums">+{rupiah(tunaiMasuk)}</dd></div>
                <div className="flex justify-between"><dt>Pengeluaran tunai</dt><dd className="tabular-nums">-{rupiah(keluarTunai)}</dd></div>
                <div className="mt-1 flex justify-between border-t border-line pt-2 text-base font-bold"><dt>Seharusnya di laci</dt><dd className="tabular-nums">{rupiah(seharusnya)}</dd></div>
              </dl>
              <div>
                <label htmlFor="dihitung" className="label">Uang tunai yang ada di laci</label>
                <input id="dihitung" inputMode="numeric" className="field text-lg font-bold tabular-nums" value={dihitung} onChange={(e) => setDihitung(e.target.value.replace(/\D/g, ""))} placeholder="Hitung lalu ketik di sini" />
              </div>
              {selisih !== null && (
                <p
                  role="status"
                  className={`rounded-lg p-3 text-center font-bold ${
                    selisih === 0 ? "bg-ok-soft text-ok" : selisih < 0 ? "bg-danger-soft text-danger" : "bg-accent-soft text-on-accent"
                  }`}
                >
                  {selisih === 0 ? "Uang pas" : selisih < 0 ? `Kurang ${rupiah(-selisih)}` : `Lebih ${rupiah(selisih)}`}
                </p>
              )}
              <div>
                <label htmlFor="catatan" className="label">Catatan</label>
                <input id="catatan" className="field" value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder="Misal: kurang karena kembalian salah" />
              </div>
              <button className="btn-primary min-h-12" disabled={proses}>{proses ? "Menyimpan..." : "Simpan tutup kasir"}</button>
              <p className="text-xs text-muted">Angka tunai masuk dan pengeluaran dihitung ulang oleh server saat disimpan.</p>
            </form>

            {riwayat.length > 0 && (
              <section className="card" aria-labelledby="h-riwayat">
                <h2 id="h-riwayat" className="border-b border-line p-4 font-bold">Tutup kasir tersimpan</h2>
                <ul className="divide-y divide-line">
                  {riwayat.map((t) => (
                    <li key={t.id} className="grid gap-1 px-4 py-3 text-sm">
                      <div className="flex justify-between gap-2">
                        <span className="font-semibold">
                          {jam(t.dibuat_pada)} · {t.dibuat_oleh ? nama[t.dibuat_oleh] ?? "-" : "-"}
                        </span>
                        <span className={`font-bold ${t.selisih === 0 ? "text-ok" : (t.selisih ?? 0) < 0 ? "text-danger" : "text-on-accent"}`}>
                          {t.selisih === 0 ? "Pas" : `${(t.selisih ?? 0) < 0 ? "Kurang" : "Lebih"} ${rupiah(Math.abs(t.selisih ?? 0))}`}
                        </span>
                      </div>
                      <span className="text-muted tabular-nums">
                        Seharusnya {rupiah(t.seharusnya)} · dihitung {rupiah(t.dihitung)}
                      </span>
                      {t.catatan && <span>{t.catatan}</span>}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </div>
      <Toast pesan={toast} tutup={() => setToast(null)} />
    </main>
  );
}
