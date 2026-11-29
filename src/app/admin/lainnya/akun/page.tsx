"use client";

import { useCallback, useEffect, useState } from "react";
import { useSesi } from "@/components/sesi";
import { KhususPemilik } from "@/components/khusus-pemilik";
import { Galat, Kepala, Memuat, Saklar } from "@/components/ui";
import { pesanError, tanggal } from "@/lib/format";
import { DOMAIN_AKUN } from "@/lib/akun";
import type { Tables } from "@/lib/supabase/database.types";

export default function Halaman() {
  return (
    <KhususPemilik judul="Akun karyawan">
      <Akun />
    </KhususPemilik>
  );
}

function Akun() {
  const { supabase, profil } = useSesi();
  const [data, setData] = useState<Tables<"profil">[] | null>(null);
  const [galat, setGalat] = useState("");

  const muat = useCallback(async () => {
    const { data, error } = await supabase.from("profil").select("*").order("aktif").order("dibuat_pada");
    if (error) return setGalat(error.message);
    setData(data);
  }, [supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    muat();
  }, [muat]);

  async function ubah(id: string, isi: Partial<Tables<"profil">>) {
    const { error } = await supabase.from("profil").update(isi).eq("id", id);
    if (error) setGalat(pesanError(error));
    muat();
  }

  return (
    <main className="pb-6">
      <Kepala judul="Akun karyawan" kembali="/admin/lainnya" />
      <div className="grid gap-4 p-4">
        <div className="rounded-lg bg-surface-2 p-3 text-sm">
          <p className="font-semibold">Cara menambah karyawan</p>
          <p className="mt-1 text-muted">
            Buka dashboard Supabase, menu Authentication, Users, lalu Add user. Isi email dengan nama pengguna ditambah <b className="text-ink">@{DOMAIN_AKUN}</b> (misal isra@{DOMAIN_AKUN}), ketik kata sandinya, dan centang Auto Confirm User. Akunnya lalu muncul di sini dan bisa kamu aktifkan. Karyawan masuk cukup dengan nama pengguna, misal <b className="text-ink">isra</b>.
          </p>
        </div>
        {galat && <Galat teks={galat} ulang={muat} />}
        {!data && !galat && <Memuat />}
        {data && (
          <ul className="grid gap-3">
            {data.map((a) => {
              const saya = a.id === profil?.id;
              return (
                <li key={a.id} className={`card grid gap-3 p-4 ${a.aktif ? "" : "border-accent"}`}>
                  <div>
                    <p className="font-bold">
                      {a.nama} {saya && <span className="text-sm font-normal text-muted">(kamu)</span>}
                    </p>
                    <p className="text-sm text-muted">Daftar {tanggal(a.dibuat_pada)}{!a.aktif && " · menunggu diaktifkan"}</p>
                  </div>
                  <Saklar id={`aktif-${a.id}`} label="Akun aktif" keterangan={saya ? "Akunmu sendiri tidak bisa dimatikan" : "Matikan kalau karyawan sudah tidak bekerja"} nyala={a.aktif} nonaktif={saya} ubah={(v) => ubah(a.id, { aktif: v })} />
                  <fieldset disabled={saya}>
                    <legend className="label">Peran</legend>
                    <div className="grid grid-cols-2 gap-2">
                      {(["karyawan", "pemilik"] as const).map((p) => (
                        <button
                          key={p}
                          type="button"
                          aria-pressed={a.peran === p}
                          onClick={() => a.peran !== p && (p === "karyawan" || confirm(`Jadikan ${a.nama} pemilik? Pemilik bisa mengubah harga, diskon, dan melihat laporan.`)) && ubah(a.id, { peran: p })}
                          className={a.peran === p ? "btn-primary" : "btn-line"}
                        >
                          {p === "pemilik" ? "Pemilik" : "Karyawan"}
                        </button>
                      ))}
                    </div>
                  </fieldset>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </main>
  );
}
