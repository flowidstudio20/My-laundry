"use client";

import { useEffect, useState } from "react";

// Aplikasi admin dipakai orang tua: tulisan dibuat besar secara bawaan.
// Ukuran disimpan per HP. Semua ukuran di aplikasi memakai rem, jadi ikut membesar bersama.
export type Ukuran = "normal" | "besar" | "sangat";
const KUNCI = "mecca-ukuran-huruf";

export function bacaUkuran(): Ukuran {
  try {
    const u = localStorage.getItem(KUNCI);
    return u === "normal" || u === "sangat" ? u : "besar";
  } catch {
    return "besar";
  }
}

function terapkan(u: Ukuran) {
  document.documentElement.dataset.huruf = u;
}

/** Dipasang di layout admin: menerapkan ukuran tulisan, dan melepasnya saat keluar dari admin. */
export function PenerapUkuran() {
  useEffect(() => {
    terapkan(bacaUkuran());
    return () => {
      delete document.documentElement.dataset.huruf;
    };
  }, []);
  return null;
}

export function PilihUkuran() {
  const [u, setU] = useState<Ukuran>("besar");
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setU(bacaUkuran());
  }, []);

  function pilih(baru: Ukuran) {
    setU(baru);
    terapkan(baru);
    try {
      localStorage.setItem(KUNCI, baru);
    } catch {
      /* penyimpanan browser tidak tersedia */
    }
  }

  const PILIHAN: { k: Ukuran; label: string; contoh: string }[] = [
    { k: "normal", label: "Normal", contoh: "text-[15px]" },
    { k: "besar", label: "Besar", contoh: "text-[18px]" },
    { k: "sangat", label: "Sangat besar", contoh: "text-[21px]" },
  ];

  return (
    <fieldset className="card p-4">
      <legend className="sr-only">Ukuran tulisan</legend>
      <p className="font-bold">Ukuran tulisan</p>
      <p className="text-sm text-muted">Pilih yang paling nyaman dibaca. Berlaku di HP ini saja.</p>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {PILIHAN.map((p) => (
          <button
            key={p.k}
            type="button"
            aria-pressed={u === p.k}
            onClick={() => pilih(p.k)}
            className={`flex min-h-20 flex-col items-center justify-center gap-1 rounded-lg border-2 px-1 font-semibold ${
              u === p.k ? "border-brand bg-brand-soft text-brand-strong" : "border-line bg-surface hover:bg-surface-2"
            }`}
          >
            <span className={`${p.contoh} font-bold leading-none`} aria-hidden>
              Aa
            </span>
            <span className="text-sm">{p.label}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}
