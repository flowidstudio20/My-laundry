"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useSesi } from "@/components/sesi";
import { Galat, Kepala, Kosong, Memuat } from "@/components/ui";
import { normalWa, tampilWa } from "@/lib/format";
import type { Tables } from "@/lib/supabase/database.types";

const PER = 40;

export default function DaftarPelanggan() {
  const { supabase, pengaturan } = useSesi();
  const [q, setQ] = useState("");
  const [baris, setBaris] = useState<Tables<"pelanggan">[] | null>(null);
  const [habis, setHabis] = useState(false);
  const [galat, setGalat] = useState("");
  const target = pengaturan?.target_stempel ?? 10;

  const muat = useCallback(
    async (dari = 0) => {
      let kueri = supabase.from("pelanggan").select("*").order("nama").range(dari, dari + PER - 1);
      const kata = q.trim().replace(/[%,()]/g, "");
      if (kata) {
        const angka = kata.replace(/\D/g, "");
        kueri = angka.length >= 3 ? kueri.ilike("no_wa", `%${normalWa(angka).slice(-10)}%`) : kueri.ilike("nama", `%${kata}%`);
      }
      const { data, error } = await kueri;
      if (error) return setGalat(error.message);
      setGalat("");
      setHabis((data ?? []).length < PER);
      setBaris((lama) => (dari === 0 ? data : [...(lama ?? []), ...data]));
    },
    [q, supabase],
  );

  useEffect(() => {
    const t = setTimeout(() => muat(0), q ? 300 : 0);
    return () => clearTimeout(t);
  }, [muat, q]);

  return (
    <main>
      <Kepala judul="Pelanggan" />
      <div className="border-b border-line bg-surface p-4">
        <label htmlFor="cari" className="sr-only">
          Cari pelanggan
        </label>
        <input id="cari" type="search" className="field" placeholder="Cari nama atau nomor WA" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {galat && <Galat teks={galat} ulang={() => muat(0)} />}
      {!baris && !galat && <Memuat />}
      {baris && baris.length === 0 && (
        <Kosong
          tahap="selesai"
          judul={q ? "Pelanggan tidak ditemukan" : "Belum ada pelanggan"}
          teks={q ? "Coba nama atau nomor lain." : "Pelanggan otomatis tersimpan saat kamu membuat nota pertama mereka."}
          aksi={!q && <Link href="/admin/nota/baru" className="btn-primary mt-2">Buat nota baru</Link>}
        />
      )}
      {baris && baris.length > 0 && (
        <ul className="divide-y divide-line bg-surface">
          {baris.map((p) => (
            <li key={p.id}>
              <Link href={`/admin/pelanggan/${p.id}`} className="flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-surface-2">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-soft font-bold text-brand-strong" aria-hidden>
                  {p.nama.charAt(0).toUpperCase()}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{p.nama}</span>
                  <span className="text-sm text-muted">{tampilWa(p.no_wa)}</span>
                </span>
                <span className={`shrink-0 text-sm font-semibold tabular-nums ${p.stempel >= target ? "text-ok" : "text-muted"}`}>
                  {p.stempel}/{target}
                  <span className="sr-only"> stempel</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {baris && !habis && (
        <div className="p-4">
          <button className="btn-line w-full" onClick={() => muat(baris.length)}>
            Muat lebih banyak
          </button>
        </div>
      )}
    </main>
  );
}
