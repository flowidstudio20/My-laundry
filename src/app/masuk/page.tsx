"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Mode = "masuk" | "daftar";

export default function MasukPage() {
  const [mode, setMode] = useState<Mode>("masuk");
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [sandi, setSandi] = useState("");
  const [proses, setProses] = useState(false);
  const [pesan, setPesan] = useState<{ jenis: "galat" | "info"; teks: string } | null>(null);

  async function kirim(e: React.FormEvent) {
    e.preventDefault();
    setPesan(null);
    if (mode === "daftar" && nama.trim().length < 2) {
      setPesan({ jenis: "galat", teks: "Isi nama kamu dulu." });
      return;
    }
    if (sandi.length < 8) {
      setPesan({ jenis: "galat", teks: "Kata sandi minimal 8 karakter." });
      return;
    }
    setProses(true);
    const supabase = createClient();
    try {
      if (mode === "masuk") {
        const { error } = await supabase.auth.signInWithPassword({ email, password: sandi });
        if (error) throw error;
        window.location.href = "/admin";
        return;
      }
      const { data, error } = await supabase.auth.signUp({
        email,
        password: sandi,
        options: {
          data: { nama: nama.trim() },
          emailRedirectTo: `${window.location.origin}/admin`,
        },
      });
      if (error) throw error;
      if (data.session) {
        window.location.href = "/admin";
        return;
      }
      setPesan({
        jenis: "info",
        teks: "Akun dibuat. Buka email kamu dan klik link konfirmasi, lalu masuk di sini.",
      });
      setMode("masuk");
    } catch (err) {
      const m = (err as Error).message;
      setPesan({
        jenis: "galat",
        teks: /Invalid login/i.test(m)
          ? "Email atau kata sandi salah."
          : /Email not confirmed/i.test(m)
            ? "Email belum dikonfirmasi. Cek kotak masuk email kamu."
            : /already registered/i.test(m)
              ? "Email ini sudah terdaftar. Silakan masuk."
              : /fetch/i.test(m)
                ? "Tidak ada koneksi internet."
                : m,
      });
    } finally {
      setProses(false);
    }
  }

  return (
    <main className="min-h-dvh bg-brand">
      <div className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-4 py-10">
        <header className="mb-8 text-center text-on-brand">
          <h1 className="font-script text-5xl leading-tight">Mecca Laundry</h1>
          <p className="mt-1 text-sm opacity-90">Aplikasi kasir dan cucian</p>
        </header>

        <div className="card p-5">
          <div role="tablist" aria-label="Pilih masuk atau daftar" className="mb-5 grid grid-cols-2 gap-1 rounded-lg bg-surface-2 p-1">
            {(["masuk", "daftar"] as Mode[]).map((m) => (
              <button
                key={m}
                role="tab"
                type="button"
                aria-selected={mode === m}
                onClick={() => {
                  setMode(m);
                  setPesan(null);
                }}
                className={`min-h-11 rounded-md text-sm font-semibold ${
                  mode === m ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink"
                }`}
              >
                {m === "masuk" ? "Masuk" : "Daftar akun baru"}
              </button>
            ))}
          </div>

          <form onSubmit={kirim} className="grid gap-4" noValidate>
            {mode === "daftar" && (
              <div>
                <label htmlFor="nama" className="label">
                  Nama
                </label>
                <input id="nama" className="field" value={nama} onChange={(e) => setNama(e.target.value)} placeholder="Nama panggilan" autoComplete="name" />
              </div>
            )}
            <div>
              <label htmlFor="email" className="label">
                Email
              </label>
              <input id="email" type="email" required className="field" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email@contoh.com" autoComplete="email" inputMode="email" />
            </div>
            <div>
              <label htmlFor="sandi" className="label">
                Kata sandi
              </label>
              <input id="sandi" type="password" required className="field" value={sandi} onChange={(e) => setSandi(e.target.value)} placeholder="Minimal 8 karakter" autoComplete={mode === "masuk" ? "current-password" : "new-password"} />
            </div>

            {pesan && (
              <p role="alert" className={`rounded-lg px-3 py-2 text-sm ${pesan.jenis === "galat" ? "bg-danger-soft text-danger" : "bg-ok-soft text-ok"}`}>
                {pesan.teks}
              </p>
            )}

            <button type="submit" className="btn-primary w-full" disabled={proses}>
              {proses ? "Mohon tunggu..." : mode === "masuk" ? "Masuk ke aplikasi" : "Buat akun"}
            </button>
            {mode === "daftar" && (
              <p className="text-sm text-muted">
                Akun baru belum bisa dipakai sampai pemilik toko mengaktifkannya.
              </p>
            )}
          </form>
        </div>
      </div>
    </main>
  );
}
