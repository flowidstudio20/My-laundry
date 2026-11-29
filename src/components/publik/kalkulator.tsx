"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { LABEL_SATUAN, rupiah } from "@/lib/format";
import type { Tables } from "@/lib/supabase/database.types";
import { IkonLayanan } from "./ikon-laundry";

type Layanan = Pick<Tables<"layanan">, "id" | "nama" | "harga" | "satuan" | "kategori" | "lama_hari">;

export function Kalkulator({ layanan }: { layanan: Layanan[] }) {
  const kiloan = layanan.filter((l) => l.kategori === "kiloan");
  const satuan = layanan.filter((l) => l.kategori === "satuan");
  const [pilih, setPilih] = useState(kiloan[0]?.id ?? 0);
  const [kg, setKg] = useState("3");
  const [potong, setPotong] = useState<Record<number, number>>({});

  const hasil = useMemo(() => {
    const l = kiloan.find((x) => x.id === pilih);
    const berat = Number(kg.replace(",", ".")) || 0;
    const nilaiKiloan = l ? Math.round(l.harga * berat) : 0;
    const nilaiSatuan = satuan.reduce((s, x) => s + x.harga * (potong[x.id] ?? 0), 0);
    return nilaiKiloan + nilaiSatuan;
  }, [kiloan, satuan, pilih, kg, potong]);

  if (!kiloan.length && !satuan.length) return null;

  return (
    <div className="card grid gap-4 p-4 sm:p-5">
      <div>
        <h3 className="text-lg font-bold">Hitung perkiraan biaya</h3>
        <p className="text-sm text-muted">Berat pasti ditimbang di toko. Ini hanya perkiraan.</p>
      </div>
      {kiloan.length > 0 && (
        <div className="grid grid-cols-[1fr_6.5rem] gap-2">
          <div>
            <label htmlFor="k-layanan" className="label">Layanan kiloan</label>
            <select id="k-layanan" className="field" value={pilih} onChange={(e) => setPilih(Number(e.target.value))}>
              {kiloan.map((l) => (
                <option key={l.id} value={l.id}>{l.nama}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="k-berat" className="label">Berat (kg)</label>
            <input id="k-berat" inputMode="decimal" className="field text-right tabular-nums" value={kg} onChange={(e) => setKg(e.target.value.replace(/[^0-9.,]/g, ""))} />
          </div>
        </div>
      )}
      {satuan.length > 0 && (
        <fieldset>
          <legend className="label">Barang satuan</legend>
          <ul className="grid gap-2">
            {satuan.map((l) => {
              const j = potong[l.id] ?? 0;
              return (
                <li key={l.id} className="flex items-center gap-2 rounded-lg border border-line p-2">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand">
                    <IkonLayanan nama={l.nama} className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1 text-sm">
                    <span className="block font-semibold">{l.nama}</span>
                    <span className="text-muted">{rupiah(l.harga)}/{LABEL_SATUAN[l.satuan]}</span>
                  </span>
                  <button type="button" aria-label={`Kurangi ${l.nama}`} className="btn-line size-11 px-0 text-lg" onClick={() => setPotong({ ...potong, [l.id]: Math.max(0, j - 1) })}>−</button>
                  <span className="w-6 text-center font-bold tabular-nums" aria-live="polite">{j}</span>
                  <button type="button" aria-label={`Tambah ${l.nama}`} className="btn-line size-11 px-0 text-lg" onClick={() => setPotong({ ...potong, [l.id]: j + 1 })}>+</button>
                </li>
              );
            })}
          </ul>
        </fieldset>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-brand-soft p-3">
        <p>
          <span className="block text-sm text-brand-strong">Perkiraan total</span>
          <span className="text-2xl font-extrabold tabular-nums text-ink" aria-live="polite">{rupiah(hasil)}</span>
        </p>
        <Link href="/pesan" className="btn-primary">Minta dijemput</Link>
      </div>
    </div>
  );
}
