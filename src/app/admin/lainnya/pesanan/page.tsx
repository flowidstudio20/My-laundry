"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useSesi } from "@/components/sesi";
import { IkonWa } from "@/components/ikon";
import { Galat, Kepala, Kosong, Memuat } from "@/components/ui";
import { pesanError, tampilWa, tanggal } from "@/lib/format";
import { linkWa } from "@/lib/wa";
import type { Tables } from "@/lib/supabase/database.types";

const LABEL = { baru: "Baru", diproses: "Dijemput", jadi_nota: "Jadi nota", batal: "Batal" } as const;

export default function Pesanan() {
  const { supabase } = useSesi();
  const [data, setData] = useState<Tables<"pesanan">[] | null>(null);
  const [galat, setGalat] = useState("");
  const [lama, setLama] = useState(false);

  const muat = useCallback(async () => {
    let q = supabase.from("pesanan").select("*").order("dibuat_pada", { ascending: false }).limit(50);
    if (!lama) q = q.in("status", ["baru", "diproses"]);
    const { data, error } = await q;
    if (error) return setGalat(error.message);
    setGalat("");
    setData(data);
  }, [supabase, lama]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    muat();
  }, [muat]);

  async function ubah(id: number, status: Tables<"pesanan">["status"]) {
    const { error } = await supabase.from("pesanan").update({ status }).eq("id", id);
    if (error) setGalat(pesanError(error));
    muat();
  }

  return (
    <main className="pb-6">
      <Kepala judul="Pesanan antar-jemput" kembali="/admin/lainnya" />
      <div className="flex gap-2 p-4 pb-0" role="group" aria-label="Saring pesanan">
        <button aria-pressed={!lama} onClick={() => setLama(false)} className={!lama ? "btn-primary min-h-10 text-sm" : "btn-line min-h-10 text-sm"}>Perlu diproses</button>
        <button aria-pressed={lama} onClick={() => setLama(true)} className={lama ? "btn-primary min-h-10 text-sm" : "btn-line min-h-10 text-sm"}>Semua</button>
      </div>
      {galat && <Galat teks={galat} ulang={muat} />}
      {!data && !galat && <Memuat />}
      {data && data.length === 0 && (
        <Kosong judul="Tidak ada pesanan" teks="Pesanan antar-jemput dari halaman website akan muncul di sini. Halaman pesan untuk pelanggan dibuat di tahap website." />
      )}
      {data && data.length > 0 && (
        <ul className="grid gap-3 p-4">
          {data.map((p) => (
            <li key={p.id} className="card grid gap-2 p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-bold">{p.nama}</p>
                  <p className="text-sm text-muted">{tampilWa(p.no_wa)} · masuk {tanggal(p.dibuat_pada, { jam: true })}</p>
                </div>
                <span className="shrink-0 rounded-md bg-surface-2 px-2 py-0.5 text-xs font-bold">{LABEL[p.status]}</span>
              </div>
              <p className="text-sm">{p.alamat}</p>
              {p.jadwal_jemput && <p className="text-sm font-semibold">Jemput: {tanggal(p.jadwal_jemput, { jam: true })}</p>}
              {p.layanan && <p className="text-sm">Layanan: {p.layanan}</p>}
              {p.catatan && <p className="text-sm text-muted">{p.catatan}</p>}
              <div className="mt-1 flex flex-wrap gap-2">
                <a href={linkWa(p.no_wa, `Halo Kak ${p.nama.split(" ")[0]}, pesanan jemput laundry Kakak sudah kami terima. Kurir Mecca Laundry segera ke lokasi ya.`)} target="_blank" rel="noopener" className="btn-soft min-h-11 px-3 text-sm">
                  <IkonWa className="size-5" /> WA
                </a>
                {p.lat && p.lng && (
                  <a href={`https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`} target="_blank" rel="noopener" className="btn-line min-h-11 px-3 text-sm">
                    Rute
                  </a>
                )}
                {p.status === "baru" && <button className="btn-line min-h-11 px-3 text-sm" onClick={() => ubah(p.id, "diproses")}>Sedang dijemput</button>}
                {(p.status === "baru" || p.status === "diproses") && (
                  <>
                    <Link href={`/admin/nota/baru?pesanan=${p.id}`} className="btn-primary min-h-11 px-3 text-sm">Buat nota</Link>
                    <button className="btn-line min-h-11 px-3 text-sm" onClick={() => confirm("Batalkan pesanan ini?") && ubah(p.id, "batal")}>Batalkan</button>
                  </>
                )}
                {p.nota_id && <Link href={`/admin/nota/${p.nota_id}`} className="btn-line min-h-11 px-3 text-sm">Lihat nota</Link>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
