"use client";

import Link from "next/link";
import { IkonKembali } from "./ikon";
import { LABEL_STATUS, type StatusNota } from "@/lib/format";
import { IlustrasiTahap } from "./publik/ilustrasi";

export function Kepala({
  judul,
  kembali,
  aksi,
}: {
  judul: string;
  kembali?: string;
  aksi?: React.ReactNode;
}) {
  return (
    <header className="sticky top-0 z-10 flex min-h-14 items-center gap-2 border-b border-line bg-surface px-2 py-1">
      {kembali ? (
        <Link href={kembali} className="flex min-h-11 shrink-0 items-center gap-1 rounded-lg pl-2 pr-3 font-semibold text-brand hover:bg-surface-2">
          <IkonKembali className="size-5" />
          Kembali
        </Link>
      ) : (
        <span className="w-2" />
      )}
      <h1 className="min-w-0 flex-1 truncate text-lg font-bold">{judul}</h1>
      {aksi}
    </header>
  );
}

const WARNA_STATUS: Record<StatusNota, string> = {
  diterima: "bg-surface-2 text-ink",
  dicuci: "bg-brand-soft text-brand-strong",
  disetrika: "bg-brand-soft text-brand-strong",
  siap: "bg-accent-soft text-on-accent",
  selesai: "bg-ok-soft text-ok",
  batal: "bg-danger-soft text-danger",
};

export function ChipStatus({ status }: { status: StatusNota }) {
  return (
    <span className={`inline-flex shrink-0 items-center rounded-md px-2 py-0.5 text-xs font-bold ${WARNA_STATUS[status]}`}>
      {LABEL_STATUS[status]}
    </span>
  );
}

export function ChipBayar({ lunas }: { lunas: boolean }) {
  return lunas ? (
    <span className="inline-flex shrink-0 rounded-md bg-ok-soft px-2 py-0.5 text-xs font-bold text-ok">Lunas</span>
  ) : (
    <span className="inline-flex shrink-0 rounded-md bg-accent-soft px-2 py-0.5 text-xs font-bold text-on-accent">Belum bayar</span>
  );
}

export function Memuat({ teks = "Memuat..." }: { teks?: string }) {
  return (
    <p role="status" className="p-6 text-center text-muted">
      {teks}
    </p>
  );
}

export function Galat({ teks, ulang }: { teks: string; ulang?: () => void }) {
  return (
    <div role="alert" className="m-4 grid gap-3 rounded-xl bg-danger-soft p-4 text-danger">
      <p className="font-semibold">Gagal memuat data</p>
      <p className="text-sm">{teks}</p>
      {ulang && (
        <button className="btn-line justify-self-start" onClick={ulang}>
          Coba lagi
        </button>
      )}
    </div>
  );
}

export function Kosong({
  judul,
  teks,
  aksi,
  tahap = "diterima",
}: {
  judul: string;
  teks: string;
  aksi?: React.ReactNode;
  tahap?: StatusNota;
}) {
  return (
    <div className="m-4 grid justify-items-center gap-2 rounded-xl border border-dashed border-line p-6 text-center">
      <span className="mb-1 grid size-24 place-items-center rounded-full bg-brand">
        <IlustrasiTahap tahap={tahap} className="size-20" />
      </span>
      <p className="font-semibold">{judul}</p>
      <p className="text-sm text-muted">{teks}</p>
      {aksi}
    </div>
  );
}

export function Toast({ pesan, tutup }: { pesan: { jenis: "ok" | "galat"; teks: string } | null; tutup: () => void }) {
  if (!pesan) return null;
  return (
    <div className="fixed inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-30 mx-auto max-w-xl px-4">
      <div
        role={pesan.jenis === "galat" ? "alert" : "status"}
        className={`flex items-start gap-3 rounded-xl p-3 text-sm font-semibold shadow-lg ${
          pesan.jenis === "galat" ? "bg-danger text-surface" : "bg-ink text-surface"
        }`}
      >
        <p className="flex-1">{pesan.teks}</p>
        <button onClick={tutup} className="min-h-6 underline" aria-label="Tutup pesan">
          Tutup
        </button>
      </div>
    </div>
  );
}

export function Saklar({
  id,
  label,
  keterangan,
  nyala,
  ubah,
  nonaktif,
}: {
  id: string;
  label: string;
  keterangan?: string;
  nyala: boolean;
  ubah: (v: boolean) => void;
  nonaktif?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-1">
      <label htmlFor={id} className="min-w-0">
        <span className="block font-semibold">{label}</span>
        {keterangan && <span className="block text-sm text-muted">{keterangan}</span>}
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={nyala}
        disabled={nonaktif}
        onClick={() => ubah(!nyala)}
        className={`relative h-8 w-14 shrink-0 rounded-full transition-colors disabled:opacity-50 ${nyala ? "bg-brand" : "bg-line"}`}
      >
        <span className={`absolute top-1 size-6 rounded-full bg-surface shadow transition-all ${nyala ? "left-7" : "left-1"}`} />
      </button>
    </div>
  );
}
