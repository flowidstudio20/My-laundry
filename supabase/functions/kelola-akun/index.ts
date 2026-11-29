// Kelola akun karyawan dari aplikasi: daftar nama pengguna, buat akun, ganti kata sandi.
// Hanya pemilik yang aktif boleh memanggil. Kunci rahasia hanya ada di server ini.
import { createClient } from "npm:@supabase/supabase-js@2";

const DOMAIN = "meccalaundry.app";
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const balas = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...CORS, "Content-Type": "application/json" } });

function kunci(nama: "SUPABASE_PUBLISHABLE_KEYS" | "SUPABASE_SECRET_KEYS", cadangan: string) {
  try {
    return JSON.parse(Deno.env.get(nama) ?? "{}").default ?? Deno.env.get(cadangan)!;
  } catch {
    return Deno.env.get(cadangan)!;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return balas({ error: "Metode tidak didukung" }, 405);

  const url = Deno.env.get("SUPABASE_URL")!;
  const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return balas({ error: "Belum masuk" }, 401);

  // Pastikan pemanggil adalah pemilik yang aktif.
  const pengguna = createClient(url, kunci("SUPABASE_PUBLISHABLE_KEYS", "SUPABASE_ANON_KEY"), {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false },
  });
  const { data: u, error: eu } = await pengguna.auth.getUser(token);
  if (eu || !u.user) return balas({ error: "Sesi tidak valid, silakan masuk lagi" }, 401);
  const { data: saya } = await pengguna.from("profil").select("peran, aktif").eq("id", u.user.id).maybeSingle();
  if (!saya?.aktif || saya.peran !== "pemilik") return balas({ error: "Hanya pemilik yang bisa mengelola akun" }, 403);

  const admin = createClient(url, kunci("SUPABASE_SECRET_KEYS", "SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  let isi: Record<string, unknown>;
  try {
    isi = await req.json();
  } catch {
    return balas({ error: "Data tidak valid" }, 400);
  }

  if (isi.aksi === "daftar") {
    const { data, error } = await admin.auth.admin.listUsers({ perPage: 200 });
    if (error) return balas({ error: error.message }, 500);
    const peta: Record<string, string> = {};
    for (const x of data.users) peta[x.id] = (x.email ?? "").replace(`@${DOMAIN}`, "");
    return balas({ pengguna: peta });
  }

  if (isi.aksi === "buat") {
    const nama = String(isi.nama ?? "").trim();
    const username = String(isi.username ?? "").trim().toLowerCase();
    const sandi = String(isi.sandi ?? "");
    const peran = isi.peran === "pemilik" ? "pemilik" : "karyawan";
    if (nama.length < 2) return balas({ error: "Isi nama" }, 400);
    if (!/^[a-z0-9._-]{3,20}$/.test(username))
      return balas({ error: "Nama pengguna 3-20 huruf kecil atau angka, tanpa spasi" }, 400);
    if (sandi.length < 8) return balas({ error: "Kata sandi minimal 8 karakter" }, 400);

    const { data, error } = await admin.auth.admin.createUser({
      email: `${username}@${DOMAIN}`,
      password: sandi,
      email_confirm: true,
      user_metadata: { nama },
    });
    if (error) {
      const sudahAda = /already|registered|exists/i.test(error.message);
      return balas({ error: sudahAda ? "Nama pengguna ini sudah dipakai" : error.message }, sudahAda ? 409 : 400);
    }
    const { error: ep } = await admin.from("profil").update({ nama, peran, aktif: true }).eq("id", data.user.id);
    if (ep) return balas({ error: ep.message }, 500);
    return balas({ id: data.user.id, username });
  }

  if (isi.aksi === "sandi") {
    const id = String(isi.id ?? "");
    const sandi = String(isi.sandi ?? "");
    if (sandi.length < 8) return balas({ error: "Kata sandi minimal 8 karakter" }, 400);
    const { error } = await admin.auth.admin.updateUserById(id, { password: sandi });
    if (error) return balas({ error: error.message }, 400);
    return balas({ ok: true });
  }

  return balas({ error: "Aksi tidak dikenal" }, 400);
});
