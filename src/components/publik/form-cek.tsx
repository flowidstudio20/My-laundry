"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function FormCek({ noWaToko }: { noWaToko: string }) {
  const router = useRouter();
  const [kode, setKode] = useState("");
  const [hp4, setHp4] = useState("");
  const [galat, setGalat] = useState("");
  const [proses, setProses] = useState(false);

  async function cari(e: React.FormEvent) {
    e.preventDefault();
    setGalat("");
    const k = kode.trim().toUpperCase();
    const nomor = /^\d+$/.test(k) ? `MCL-${k.padStart(4, "0")}` : k.replace(/^MCL-?/, "MCL-");
    if (!/^MCL-\d+$/.test(nomor)) return setGalat("Nomor nota tidak dikenali. Contoh: MCL-0012.");
    if (!/^\d{4}$/.test(hp4)) return setGalat("Isi 4 angka terakhir nomor HP yang didaftarkan.");
    setProses(true);
    const { data, error } = await createClient().rpc("cari_nota", { p_kode: nomor, p_hp4: hp4 });
    setProses(false);
    if (error) return setGalat(/fetch/i.test(error.message) ? "Tidak ada koneksi internet." : error.message);
    if (!data) return setGalat("Nota tidak ditemukan. Periksa lagi nomor nota dan 4 angka terakhir HP.");
    router.push(`/n/${data}`);
  }

  return (
    <form onSubmit={cari} className="card mt-6 grid gap-4 p-5" noValidate>
      <div>
        <label htmlFor="kode" className="label">Nomor nota</label>
        <input id="kode" className="field uppercase" value={kode} onChange={(e) => setKode(e.target.value)} placeholder="MCL-0012" autoComplete="off" autoCapitalize="characters" />
      </div>
      <div>
        <label htmlFor="hp4" className="label">4 angka terakhir nomor HP</label>
        <input id="hp4" inputMode="numeric" maxLength={4} className="field tracking-widest" value={hp4} onChange={(e) => setHp4(e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="1234" autoComplete="off" />
      </div>
      {galat && <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{galat}</p>}
      <button className="btn-primary" disabled={proses}>{proses ? "Mencari..." : "Lihat status"}</button>
      <p className="text-sm text-muted">
        Lupa nomor nota?{" "}
        <a href={`https://wa.me/${noWaToko}?text=${encodeURIComponent("Halo Mecca Laundry, saya mau cek status cucian saya.")}`} target="_blank" rel="noopener" className="font-semibold text-brand underline">
          Tanya lewat WhatsApp
        </a>
      </p>
    </form>
  );
}
