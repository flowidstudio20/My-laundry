"use server";

import { updateTag } from "next/cache";
import { createClient } from "@/lib/supabase/server";

/** Dipanggil aplikasi admin setelah harga atau pengaturan toko diubah, supaya website ikut berubah. */
export async function segarkanWebsite() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) return;
  updateTag("publik");
}
