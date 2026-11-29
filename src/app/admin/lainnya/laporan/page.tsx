"use client";

import { useCallback, useEffect, useState } from "react";
import { useSesi } from "@/components/sesi";
import { KhususPemilik } from "@/components/khusus-pemilik";
import { Galat, Kepala, Memuat } from "@/components/ui";
import { hariIni, rupiah, tanggal } from "@/lib/format";

type Baris = { tanggal: string; jumlah_nota: number; pendapatan: number; belum_dibayar: number };

const RENTANG = [
  { k: "hari", label: "Hari ini" },
  { k: "7", label: "7 hari" },
  { k: "bulan", label: "Bulan ini" },
  { k: "lalu", label: "Bulan lalu" },
] as const;
type Rentang = (typeof RENTANG)[number]["k"];

function batas(r: Rentang): [string, string] {
  const kini = hariIni();
  const [y, m] = kini.split("-").map(Number);
  const pad = (n: number) => String(n).padStart(2, "0");
  if (r === "hari") return [kini, kini];
  if (r === "7") return [hariIni(-6), kini];
  if (r === "bulan") return [`${y}-${pad(m)}-01`, kini];
  const ly = m === 1 ? y - 1 : y;
  const lm = m === 1 ? 12 : m - 1;
  const akhir = new Date(Date.UTC(ly, lm, 0)).getUTCDate();
  return [`${ly}-${pad(lm)}-01`, `${ly}-${pad(lm)}-${pad(akhir)}`];
}

export default function Halaman() {
  return (
    <KhususPemilik judul="Laporan">
      <Laporan />
    </KhususPemilik>
  );
}

function Laporan() {
  const { supabase } = useSesi();
  const [r, setR] = useState<Rentang>("7");
  const [data, setData] = useState<Baris[] | null>(null);
  const [galat, setGalat] = useState("");

  const muat = useCallback(async () => {
    setData(null);
    const [dari, sampai] = batas(r);
    const { data, error } = await supabase.rpc("laporan_pendapatan", { p_dari: dari, p_sampai: sampai });
    if (error) return setGalat(error.message);
    setGalat("");
    setData(data);
  }, [r, supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    muat();
  }, [muat]);

  const total = (data ?? []).reduce(
    (a, b) => ({ nota: a.nota + b.jumlah_nota, masuk: a.masuk + b.pendapatan, belum: a.belum + b.belum_dibayar }),
    { nota: 0, masuk: 0, belum: 0 },
  );
  const puncak = Math.max(1, ...(data ?? []).map((b) => b.pendapatan + b.belum_dibayar));

  return (
    <main className="pb-6">
      <Kepala judul="Laporan pendapatan" kembali="/admin/lainnya" />
      <div className="-mx-0 flex gap-2 overflow-x-auto p-4 pb-0" role="group" aria-label="Pilih rentang">
        {RENTANG.map((x) => (
          <button key={x.k} aria-pressed={r === x.k} onClick={() => setR(x.k)} className={`${r === x.k ? "btn-primary" : "btn-line"} min-h-10 shrink-0 text-sm`}>
            {x.label}
          </button>
        ))}
      </div>
      {galat && <Galat teks={galat} ulang={muat} />}
      {!data && !galat && <Memuat />}
      {data && (
        <div className="grid gap-4 p-4">
          <section className="card p-4" aria-label="Ringkasan">
            <p className="text-sm text-muted">Pendapatan dari nota lunas</p>
            <p className="text-3xl font-extrabold tabular-nums">{rupiah(total.masuk)}</p>
            <dl className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-lg bg-surface-2 p-2">
                <dt className="text-xs text-muted">Jumlah nota</dt>
                <dd className="text-lg font-bold tabular-nums">{total.nota}</dd>
              </div>
              <div className="rounded-lg bg-accent-soft p-2 text-on-accent">
                <dt className="text-xs">Belum dibayar</dt>
                <dd className="text-lg font-bold tabular-nums">{rupiah(total.belum)}</dd>
              </div>
            </dl>
            <p className="mt-3 text-xs text-muted">Dihitung dari tanggal nota dibuat. Nota batal tidak dihitung.</p>
          </section>

          {data.length === 0 ? (
            <p className="rounded-lg border border-dashed border-line p-6 text-center text-sm text-muted">Belum ada nota pada rentang ini.</p>
          ) : (
            <section className="card" aria-labelledby="h-harian">
              <h2 id="h-harian" className="border-b border-line p-4 font-bold">
                Pendapatan per hari
              </h2>
              <ul className="divide-y divide-line">
                {[...data].reverse().map((b) => (
                  <li key={b.tanggal} className="grid gap-1 px-4 py-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-semibold">{tanggal(`${b.tanggal}T12:00:00+07:00`)}</span>
                      <span className="font-bold tabular-nums">{rupiah(b.pendapatan)}</span>
                    </div>
                    <div className="flex h-2 overflow-hidden rounded-full bg-surface-2" aria-hidden>
                      <span className="bg-brand" style={{ width: `${(b.pendapatan / puncak) * 100}%` }} />
                      <span className="bg-accent" style={{ width: `${(b.belum_dibayar / puncak) * 100}%` }} />
                    </div>
                    <span className="text-xs text-muted">
                      {b.jumlah_nota} nota{b.belum_dibayar > 0 && ` · ${rupiah(b.belum_dibayar)} belum dibayar`}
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
