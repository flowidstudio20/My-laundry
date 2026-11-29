"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Tables } from "@/lib/supabase/database.types";

type Sesi = {
  supabase: ReturnType<typeof createClient>;
  profil: Tables<"profil"> | null;
  pengaturan: Tables<"pengaturan"> | null;
  pemilik: boolean;
  muat: () => Promise<void>;
};

const Konteks = createContext<Sesi | null>(null);

export function useSesi() {
  const s = useContext(Konteks);
  if (!s) throw new Error("useSesi dipakai di luar SesiProvider");
  return s;
}

type Status = "memuat" | "siap" | "galat";

export function SesiProvider({ children }: { children: React.ReactNode }) {
  const supabase = useMemo(() => createClient(), []);
  const [status, setStatus] = useState<Status>("memuat");
  const [galat, setGalat] = useState("");
  const [profil, setProfil] = useState<Tables<"profil"> | null>(null);
  const [pengaturan, setPengaturan] = useState<Tables<"pengaturan"> | null>(null);

  const muat = useCallback(async () => {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) {
      window.location.replace("/masuk");
      return;
    }
    const [p, s] = await Promise.all([
      supabase.from("profil").select("*").eq("id", u.user.id).maybeSingle(),
      supabase.from("pengaturan").select("*").eq("id", 1).maybeSingle(),
    ]);
    if (p.error || s.error) {
      setGalat((p.error ?? s.error)!.message);
      setStatus("galat");
      return;
    }
    setProfil(p.data);
    setPengaturan(s.data);
    setStatus("siap");
  }, [supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    muat();
    const { data } = supabase.auth.onAuthStateChange((e) => {
      if (e === "SIGNED_OUT") window.location.replace("/masuk");
    });
    return () => data.subscription.unsubscribe();
  }, [supabase, muat]);

  if (status === "memuat") {
    return (
      <div className="grid min-h-dvh place-items-center text-muted" role="status">
        Memuat akun...
      </div>
    );
  }
  if (status === "galat") {
    return (
      <div className="mx-auto grid min-h-dvh max-w-sm content-center gap-3 p-4 text-center">
        <p className="font-semibold">Gagal memuat akun</p>
        <p className="text-sm text-muted">{galat}</p>
        <button className="btn-primary" onClick={() => location.reload()}>
          Muat ulang
        </button>
      </div>
    );
  }
  if (!profil?.aktif) {
    return <MenungguAktif supabase={supabase} nama={profil?.nama ?? ""} />;
  }

  return (
    <Konteks.Provider
      value={{ supabase, profil, pengaturan, pemilik: profil.peran === "pemilik", muat }}
    >
      {children}
    </Konteks.Provider>
  );
}

function MenungguAktif({ supabase, nama }: { supabase: Sesi["supabase"]; nama: string }) {
  return (
    <main className="mx-auto grid min-h-dvh max-w-sm content-center gap-4 p-4">
      <h1 className="text-xl font-bold">Akun belum aktif</h1>
      <p className="text-muted">
        Halo {nama}. Akunmu sudah terdaftar, tapi pemilik toko perlu mengaktifkannya dulu di menu
        Lainnya, Akun karyawan. Setelah diaktifkan, buka lagi halaman ini.
      </p>
      <button className="btn-primary" onClick={() => location.reload()}>
        Cek lagi
      </button>
      <button className="btn-line" onClick={() => supabase.auth.signOut()}>
        Keluar
      </button>
    </main>
  );
}
