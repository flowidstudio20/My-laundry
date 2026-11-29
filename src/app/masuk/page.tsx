"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { emailAkun } from "@/lib/akun";
import { IlustrasiHero } from "@/components/publik/ilustrasi";
import { PenerapUkuran } from "@/components/ukuran-huruf";

export default function MasukPage() {
  const [nama, setNama] = useState("");
  const [sandi, setSandi] = useState("");
  const [lihat, setLihat] = useState(false);
  const [proses, setProses] = useState(false);
  const [galat, setGalat] = useState("");

  async function kirim(e: React.FormEvent) {
    e.preventDefault();
    setGalat("");
    if (!nama.trim()) return setGalat("Isi nama pengguna.");
    if (!sandi) return setGalat("Isi kata sandi.");
    setProses(true);
    const { error } = await createClient().auth.signInWithPassword({ email: emailAkun(nama), password: sandi });
    setProses(false);
    if (!error) {
      window.location.replace("/admin");
      return;
    }
    setGalat(
      /Invalid login/i.test(error.message)
        ? "Nama pengguna atau kata sandi salah."
        : /fetch/i.test(error.message)
          ? "Tidak ada koneksi internet."
          : error.message,
    );
  }

  return (
    <main className="min-h-dvh bg-[linear-gradient(160deg,#0b4da2_0%,#083a7a_100%)]">
      <PenerapUkuran />
      <div className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-4 py-10">
        <IlustrasiHero className="mx-auto mb-2 w-52" />
        <header className="mb-8 text-center text-white">
          <h1 className="font-script text-5xl leading-tight">Mecca Laundry</h1>
          <p className="mt-1 text-sm opacity-90">Aplikasi kasir dan cucian</p>
        </header>

        <form onSubmit={kirim} className="card grid gap-4 p-5" noValidate>
          <div>
            <label htmlFor="nama" className="label">
              Nama pengguna
            </label>
            <input
              id="nama"
              className="field"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Misal: isra"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
            />
          </div>
          <div>
            <label htmlFor="sandi" className="label">
              Kata sandi
            </label>
            <div className="relative">
              <input
                id="sandi"
                type={lihat ? "text" : "password"}
                className="field pr-20"
                value={sandi}
                onChange={(e) => setSandi(e.target.value)}
                placeholder="Kata sandi"
                autoComplete="current-password"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
              />
              <button
                type="button"
                onClick={() => setLihat(!lihat)}
                aria-pressed={lihat}
                className="absolute inset-y-0 right-1 my-1 rounded-md px-3 text-sm font-semibold text-brand hover:bg-surface-2"
              >
                {lihat ? "Tutup" : "Lihat"}
              </button>
            </div>
            <p className="mt-1 text-xs text-muted">Huruf besar dan kecil dibedakan. Cek juga isian otomatis dari browser.</p>
          </div>

          {galat && (
            <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
              {galat}
            </p>
          )}

          <button type="submit" className="btn-primary w-full" disabled={proses}>
            {proses ? "Mohon tunggu..." : "Masuk ke aplikasi"}
          </button>
          <p className="text-sm text-muted">Belum punya akun? Minta pemilik toko membuatkannya.</p>
        </form>
      </div>
    </main>
  );
}
