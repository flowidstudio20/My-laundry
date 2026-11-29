"use client";

import { useCallback, useEffect, useState } from "react";
import { useSesi } from "@/components/sesi";
import { KhususPemilik } from "@/components/khusus-pemilik";
import { Galat, Kepala, Memuat, Saklar, Toast } from "@/components/ui";
import { pesanError, tanggal } from "@/lib/format";
import type { Tables } from "@/lib/supabase/database.types";

type Pesan = { jenis: "ok" | "galat"; teks: string } | null;

export default function Halaman() {
  return (
    <KhususPemilik judul="Akun karyawan">
      <Akun />
    </KhususPemilik>
  );
}

/** Memanggil Edge Function kelola-akun dan mengembalikan pesan galat yang bisa dibaca. */
function useKelolaAkun() {
  const { supabase } = useSesi();
  return useCallback(
    async <T,>(body: Record<string, unknown>): Promise<T> => {
      const { data, error } = await supabase.functions.invoke("kelola-akun", { body });
      if (error) {
        const isi = await (error as { context?: Response }).context?.json?.().catch(() => null);
        throw new Error(isi?.error ?? error.message);
      }
      return data as T;
    },
    [supabase],
  );
}

function Akun() {
  const { supabase, profil } = useSesi();
  const kelola = useKelolaAkun();
  const [data, setData] = useState<Tables<"profil">[] | null>(null);
  const [nama, setNama] = useState<Record<string, string>>({});
  const [galat, setGalat] = useState("");
  const [tambah, setTambah] = useState(false);
  const [gantiSandi, setGantiSandi] = useState<string | null>(null);
  const [toast, setToast] = useState<Pesan>(null);

  const muat = useCallback(async () => {
    const [p, u] = await Promise.all([
      supabase.from("profil").select("*").order("aktif", { ascending: false }).order("dibuat_pada"),
      kelola<{ pengguna: Record<string, string> }>({ aksi: "daftar" }).catch(() => null),
    ]);
    if (p.error) return setGalat(p.error.message);
    setGalat("");
    setData(p.data);
    if (u) setNama(u.pengguna);
  }, [supabase, kelola]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    muat();
  }, [muat]);

  async function ubah(id: string, isi: Partial<Tables<"profil">>) {
    const { error } = await supabase.from("profil").update(isi).eq("id", id);
    if (error) setToast({ jenis: "galat", teks: pesanError(error) });
    muat();
  }

  return (
    <main className="pb-6">
      <Kepala
        judul="Akun karyawan"
        kembali="/admin/lainnya"
        aksi={
          !tambah && (
            <button className="btn-primary min-h-11 px-3 text-sm" onClick={() => setTambah(true)}>
              Tambah akun
            </button>
          )
        }
      />
      <div className="grid gap-4 p-4">
        {tambah && (
          <FormAkunBaru
            selesai={(teks) => {
              setTambah(false);
              if (teks) setToast({ jenis: "ok", teks });
              muat();
            }}
          />
        )}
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
                    <p className="text-sm text-muted">
                      {nama[a.id] ? <>Login: <b className="text-ink">{nama[a.id]}</b> · </> : null}
                      dibuat {tanggal(a.dibuat_pada)}
                      {!a.aktif && " · tidak aktif"}
                    </p>
                  </div>
                  <Saklar
                    id={`aktif-${a.id}`}
                    label="Akun aktif"
                    keterangan={saya ? "Akunmu sendiri tidak bisa dimatikan" : "Matikan kalau karyawan sudah tidak bekerja"}
                    nyala={a.aktif}
                    nonaktif={saya}
                    ubah={(v) => ubah(a.id, { aktif: v })}
                  />
                  <fieldset disabled={saya}>
                    <legend className="label">Peran</legend>
                    <div className="grid grid-cols-2 gap-2">
                      {(["karyawan", "pemilik"] as const).map((p) => (
                        <button
                          key={p}
                          type="button"
                          aria-pressed={a.peran === p}
                          onClick={() =>
                            a.peran !== p &&
                            (p === "karyawan" || confirm(`Jadikan ${a.nama} pemilik? Pemilik bisa mengubah harga, diskon, melihat laporan, dan mengelola akun.`)) &&
                            ubah(a.id, { peran: p })
                          }
                          className={a.peran === p ? "btn-primary" : "btn-line"}
                        >
                          {p === "pemilik" ? "Pemilik" : "Karyawan"}
                        </button>
                      ))}
                    </div>
                  </fieldset>
                  {gantiSandi === a.id ? (
                    <FormGantiSandi
                      id={a.id}
                      nama={a.nama}
                      selesai={(teks) => {
                        setGantiSandi(null);
                        if (teks) setToast({ jenis: "ok", teks });
                      }}
                    />
                  ) : (
                    <button className="btn-line" onClick={() => setGantiSandi(a.id)}>
                      Ganti kata sandi
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <Toast pesan={toast} tutup={() => setToast(null)} />
    </main>
  );
}

function FormAkunBaru({ selesai }: { selesai: (pesan?: string) => void }) {
  const kelola = useKelolaAkun();
  const [nama, setNama] = useState("");
  const [username, setUsername] = useState("");
  const [sandi, setSandi] = useState("");
  const [peran, setPeran] = useState<"karyawan" | "pemilik">("karyawan");
  const [galat, setGalat] = useState("");
  const [proses, setProses] = useState(false);

  async function simpan(e: React.FormEvent) {
    e.preventDefault();
    setGalat("");
    if (nama.trim().length < 2) return setGalat("Isi nama karyawan.");
    if (!/^[a-z0-9._-]{3,20}$/.test(username)) return setGalat("Nama pengguna 3-20 huruf kecil atau angka, tanpa spasi.");
    if (sandi.length < 8) return setGalat("Kata sandi minimal 8 karakter.");
    setProses(true);
    try {
      await kelola({ aksi: "buat", nama: nama.trim(), username, sandi, peran });
      selesai(`Akun ${username} dibuat. Beri tahu ${nama.trim()} nama pengguna dan kata sandinya.`);
    } catch (err) {
      setGalat((err as Error).message);
    } finally {
      setProses(false);
    }
  }

  return (
    <form onSubmit={simpan} className="card grid gap-3 border-brand p-4" noValidate>
      <p className="font-bold">Akun baru</p>
      <div>
        <label htmlFor="b-nama" className="label">Nama karyawan</label>
        <input id="b-nama" className="field" value={nama} onChange={(e) => setNama(e.target.value)} placeholder="Nama yang tampil di aplikasi" autoComplete="off" />
      </div>
      <div>
        <label htmlFor="b-user" className="label">Nama pengguna (untuk login)</label>
        <input
          id="b-user"
          className="field"
          value={username}
          onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/\s/g, ""))}
          placeholder="Misal: rina"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
        />
      </div>
      <div>
        <label htmlFor="b-sandi" className="label">Kata sandi</label>
        <input id="b-sandi" type="password" className="field" value={sandi} onChange={(e) => setSandi(e.target.value)} placeholder="Minimal 8 karakter" autoComplete="new-password" />
      </div>
      <fieldset>
        <legend className="label">Peran</legend>
        <div className="grid grid-cols-2 gap-2">
          {(["karyawan", "pemilik"] as const).map((p) => (
            <button key={p} type="button" aria-pressed={peran === p} onClick={() => setPeran(p)} className={peran === p ? "btn-primary" : "btn-line"}>
              {p === "pemilik" ? "Pemilik" : "Karyawan"}
            </button>
          ))}
        </div>
      </fieldset>
      {galat && <p role="alert" className="text-sm font-semibold text-danger">{galat}</p>}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="btn-line" onClick={() => selesai()}>Batal</button>
        <button className="btn-primary" disabled={proses}>{proses ? "Membuat..." : "Buat akun"}</button>
      </div>
    </form>
  );
}

function FormGantiSandi({ id, nama, selesai }: { id: string; nama: string; selesai: (pesan?: string) => void }) {
  const kelola = useKelolaAkun();
  const [sandi, setSandi] = useState("");
  const [galat, setGalat] = useState("");
  const [proses, setProses] = useState(false);

  async function simpan(e: React.FormEvent) {
    e.preventDefault();
    if (sandi.length < 8) return setGalat("Kata sandi minimal 8 karakter.");
    setProses(true);
    try {
      await kelola({ aksi: "sandi", id, sandi });
      selesai(`Kata sandi ${nama} diganti`);
    } catch (err) {
      setGalat((err as Error).message);
    } finally {
      setProses(false);
    }
  }

  return (
    <form onSubmit={simpan} className="grid gap-2 rounded-lg bg-surface-2 p-3" noValidate>
      <label htmlFor={`s-${id}`} className="label">Kata sandi baru untuk {nama}</label>
      <input id={`s-${id}`} type="password" className="field" value={sandi} onChange={(e) => setSandi(e.target.value)} placeholder="Minimal 8 karakter" autoComplete="new-password" />
      {galat && <p role="alert" className="text-sm font-semibold text-danger">{galat}</p>}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="btn-line" onClick={() => selesai()}>Batal</button>
        <button className="btn-primary" disabled={proses}>{proses ? "Menyimpan..." : "Simpan"}</button>
      </div>
    </form>
  );
}
