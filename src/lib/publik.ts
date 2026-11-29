import { cacheLife, cacheTag } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import type { Database, Tables } from "./supabase/database.types";

export type JamBuka = Record<string, { buka: string; tutup: string } | null>;
export type DataPublik = {
  toko: Tables<"pengaturan">;
  layanan: Tables<"layanan">[];
  qrisUrl: string | null;
};

/**
 * Info toko dan daftar harga untuk halaman publik.
 * Disimpan di cache supaya website cepat; disegarkan saat pemilik mengubah harga atau pengaturan.
 */
export async function ambilDataPublik(): Promise<DataPublik> {
  "use cache";
  cacheTag("publik");
  cacheLife("hours");

  const supabase = createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false } },
  );
  const [toko, layanan] = await Promise.all([
    supabase.from("pengaturan").select("*").eq("id", 1).single(),
    supabase.from("layanan").select("*").eq("aktif", true).order("urutan"),
  ]);
  if (toko.error) throw toko.error;
  if (layanan.error) throw layanan.error;
  const qrisUrl = toko.data.qris_path
    ? supabase.storage.from("aset").getPublicUrl(toko.data.qris_path).data.publicUrl
    : null;
  return { toko: toko.data, layanan: layanan.data, qrisUrl };
}

export const HARI = ["minggu", "senin", "selasa", "rabu", "kamis", "jumat", "sabtu"] as const;

export function situsUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
}
