import { connection } from "next/server";
import { createClient } from "@supabase/supabase-js";

// Dipanggil Vercel Cron sekali sehari (lihat vercel.json).
// Supabase gratis menidurkan database yang 7 hari tidak dipakai; satu query kecil ini mencegahnya.
export async function GET() {
  await connection();
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false } },
  );
  const { error } = await supabase.from("pengaturan").select("id").eq("id", 1).single();
  if (error) return Response.json({ ok: false }, { status: 500 });
  return Response.json({ ok: true, waktu: new Date().toISOString() });
}
