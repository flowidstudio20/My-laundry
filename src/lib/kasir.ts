import { hariIni } from "./format";

export const KATEGORI_PENGELUARAN = [
  "Deterjen & pewangi",
  "Plastik & kemasan",
  "Listrik",
  "Air",
  "Gas",
  "Gaji",
  "Bensin antar-jemput",
  "Perawatan mesin",
  "Sewa tempat",
  "Lainnya",
] as const;

export const RENTANG = [
  { k: "hari", label: "Hari ini" },
  { k: "7", label: "7 hari" },
  { k: "bulan", label: "Bulan ini" },
  { k: "lalu", label: "Bulan lalu" },
] as const;
export type Rentang = (typeof RENTANG)[number]["k"];

/** Tanggal awal dan akhir (YYYY-MM-DD, WIB) untuk rentang laporan. */
export function batasRentang(r: Rentang): [string, string] {
  const kini = hariIni();
  const [y, m] = kini.split("-").map(Number);
  const pad = (n: number) => String(n).padStart(2, "0");
  if (r === "hari") return [kini, kini];
  if (r === "7") return [hariIni(-6), kini];
  if (r === "bulan") return [`${y}-${pad(m)}-01`, kini];
  const ly = m === 1 ? y - 1 : y;
  const lm = m === 1 ? 12 : m - 1;
  const akhir = new Date(Date.UTC(ly, lm, 0)).getUTCDate();
  return [`${ly}-${pad(lm)}-01`, `${ly}-${pad(lm)}-${pad(akhir)}`];
}

/** "2026-11-29" menjadi tanggal yang bisa diformat sebagai hari di WIB. */
export const isoTanggal = (t: string) => `${t}T12:00:00+07:00`;
