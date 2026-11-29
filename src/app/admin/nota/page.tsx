"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useSesi } from "@/components/sesi";
import { IkonScan, IkonTambah } from "@/components/ikon";
import { ChipBayar, ChipStatus, Galat, Kepala, Kosong, Memuat } from "@/components/ui";
import { rupiah, tanggal, type StatusNota } from "@/lib/format";

type Baris = {
  id: number;
  kode: string;
  status: StatusNota;
  status_bayar: "belum" | "lunas";
  total: number;
  dibuat_pada: string;
  pelanggan: { nama: string } | null;
};

const FILTER = [
  { k: "aktif", label: "Belum diambil" },
  { k: "belum", label: "Belum bayar" },
  { k: "selesai", label: "Sudah diambil" },
  { k: "semua", label: "Semua" },
] as const;
type Filter = (typeof FILTER)[number]["k"];

const PER = 30;

export default function DaftarNota() {
  const { supabase } = useSesi();
  const [filter, setFilter] = useState<Filter>("aktif");
  const [q, setQ] = useState("");
  const [baris, setBaris] = useState<Baris[] | null>(null);
  const [habis, setHabis] = useState(false);
  const [galat, setGalat] = useState("");

  const muat = useCallback(
    async (dari = 0) => {
      setGalat("");
      let kueri = supabase
        .from("nota")
        .select("id,kode,status,status_bayar,total,dibuat_pada,pelanggan!inner(nama)")
        .order("dibuat_pada", { ascending: false })
        .range(dari, dari + PER - 1);
      if (filter === "aktif") kueri = kueri.in("status", ["diterima", "dicuci", "disetrika", "siap"]);
      if (filter === "belum") kueri = kueri.eq("status_bayar", "belum").neq("status", "batal");
      if (filter === "selesai") kueri = kueri.eq("status", "selesai");
      const kata = q.trim().replace(/[%,()]/g, "");
      if (kata) {
        kueri = /^(mcl-?)?\d+$/i.test(kata)
          ? kueri.ilike("kode", `%${kata.replace(/^mcl-?/i, "")}%`)
          : kueri.ilike("pelanggan.nama", `%${kata}%`);
      }
      const { data, error } = await kueri;
      if (error) return setGalat(error.message);
      const hasil = (data ?? []) as Baris[];
      setHabis(hasil.length < PER);
      setBaris((lama) => (dari === 0 ? hasil : [...(lama ?? []), ...hasil]));
    },
    [supabase, filter, q],
  );

  useEffect(() => {
    const t = setTimeout(() => muat(0), q ? 300 : 0);
    return () => clearTimeout(t);
  }, [muat, q]);

  return (
    <main>
      <Kepala
        judul="Nota"
        aksi={
          <div className="flex gap-1">
            <Link href="/admin/nota/scan" className="grid size-11 place-items-center rounded-lg hover:bg-surface-2" aria-label="Scan QR nota">
              <IkonScan className="size-6" />
            </Link>
            <Link href="/admin/nota/baru" className="btn-primary min-h-11 px-3 text-sm">
              <IkonTambah className="size-5" /> Baru
            </Link>
          </div>
        }
      />
      <div className="grid gap-3 border-b border-line bg-surface p-4">
        <label htmlFor="cari" className="sr-only">
          Cari nota
        </label>
        <input id="cari" type="search" className="field" placeholder="Cari nomor nota atau nama" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4" role="group" aria-label="Saring nota">
          {FILTER.map((f) => (
            <button
              key={f.k}
              aria-pressed={filter === f.k}
              onClick={() => {
                setBaris(null);
                setFilter(f.k);
              }}
              className={`min-h-10 shrink-0 rounded-full border px-4 text-sm font-semibold ${
                filter === f.k ? "border-brand bg-brand text-on-brand" : "border-line bg-surface text-ink hover:bg-surface-2"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {galat && <Galat teks={galat} ulang={() => muat(0)} />}
      {!baris && !galat && <Memuat />}
      {baris && baris.length === 0 && (
        <Kosong
          judul={q ? "Nota tidak ditemukan" : "Belum ada nota di sini"}
          teks={q ? "Coba nomor nota lain, atau ganti saringan ke Semua." : "Nota baru muncul di sini setelah dibuat."}
          aksi={!q && <Link href="/admin/nota/baru" className="btn-primary mt-2">Buat nota baru</Link>}
        />
      )}
      {baris && baris.length > 0 && (
        <ul className="divide-y divide-line bg-surface">
          {baris.map((n) => (
            <li key={n.id}>
              <Link href={`/admin/nota/${n.id}`} className="flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-surface-2">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{n.pelanggan?.nama}</span>
                  <span className="text-sm text-muted">
                    {n.kode} · {tanggal(n.dibuat_pada, { pendek: true })}
                  </span>
                </span>
                <span className="grid justify-items-end gap-1">
                  <span className="font-bold tabular-nums">{rupiah(n.total)}</span>
                  <span className="flex gap-1">
                    <ChipStatus status={n.status} />
                    {n.status !== "batal" && n.status_bayar === "belum" && <ChipBayar lunas={false} />}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {baris && !habis && (
        <div className="p-4">
          <button className="btn-line w-full" onClick={() => muat(baris.length)}>
            Muat nota lebih lama
          </button>
        </div>
      )}
    </main>
  );
}
