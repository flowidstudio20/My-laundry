import type { Enums } from "./supabase/database.types";

export type StatusNota = Enums<"status_nota">;

export const ALUR_STATUS: StatusNota[] = ["diterima", "dicuci", "disetrika", "siap", "selesai"];

export const LABEL_STATUS: Record<StatusNota, string> = {
  diterima: "Diterima",
  dicuci: "Dicuci",
  disetrika: "Disetrika",
  siap: "Siap diambil",
  selesai: "Sudah diambil",
  batal: "Batal",
};

export const LABEL_METODE: Record<Enums<"metode_bayar">, string> = {
  tunai: "Tunai",
  transfer: "Transfer",
  qris: "QRIS",
};

export const LABEL_SATUAN: Record<Enums<"satuan_layanan">, string> = {
  kg: "kg",
  pcs: "pcs",
  m2: "m²",
};

export function rupiah(n: number | null | undefined) {
  return "Rp" + new Intl.NumberFormat("id-ID").format(Math.round(n ?? 0));
}

export function angka(n: number) {
  return new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(n);
}

const TZ = "Asia/Jakarta";

export function tanggal(iso: string | null | undefined, opsi?: { jam?: boolean; pendek?: boolean }) {
  if (!iso) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: TZ,
    weekday: opsi?.pendek ? undefined : "short",
    day: "numeric",
    month: "short",
    ...(opsi?.jam ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(new Date(iso));
}

export function jam(iso: string) {
  return new Intl.DateTimeFormat("id-ID", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(
    new Date(iso),
  );
}

/** Tanggal hari ini di WIB, format YYYY-MM-DD. */
export function hariIni(geser = 0) {
  const d = new Date(Date.now() + geser * 86400000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(d);
}

/** Awal hari ini (WIB) sebagai ISO, untuk filter dibuat_pada. */
export function awalHariIni() {
  return new Date(`${hariIni()}T00:00:00+07:00`).toISOString();
}

export function hariLalu(iso: string) {
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
}

/** 0812-3456-7890 untuk tampilan. */
export function tampilWa(no: string) {
  const lokal = no.startsWith("62") ? "0" + no.slice(2) : no;
  return lokal.replace(/(\d{4})(\d{4})(\d+)/, "$1-$2-$3");
}

export function normalWa(input: string) {
  const d = input.replace(/\D/g, "");
  if (d.startsWith("62")) return d;
  if (d.startsWith("0")) return "62" + d.slice(1);
  if (d.startsWith("8")) return "62" + d;
  return d;
}

export function waValid(input: string) {
  return /^62[0-9]{8,13}$/.test(normalWa(input));
}

export function pesanError(e: unknown) {
  const m = (e as { message?: string })?.message ?? String(e);
  if (/Failed to fetch|NetworkError/i.test(m)) return "Tidak ada koneksi internet. Coba lagi.";
  if (/duplicate key.*no_wa/i.test(m)) return "Nomor WA ini sudah terdaftar sebagai pelanggan lain.";
  if (/row-level security|permission denied/i.test(m)) return "Akun kamu tidak punya izin untuk ini.";
  return m;
}
