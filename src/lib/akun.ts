// Login memakai nama pengguna, bukan email. Supabase tetap butuh format email,
// jadi nama pengguna "isra" disimpan sebagai "isra@meccalaundry.app".
// Tidak ada email yang dikirim ke alamat ini.
export const DOMAIN_AKUN = "meccalaundry.app";

export function emailAkun(namaPengguna: string) {
  const n = namaPengguna.trim().toLowerCase();
  return n.includes("@") ? n : `${n.replace(/\s+/g, "")}@${DOMAIN_AKUN}`;
}
