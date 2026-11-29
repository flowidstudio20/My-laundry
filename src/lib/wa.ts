import type { Tables } from "./supabase/database.types";
import { LABEL_METODE, LABEL_SATUAN, LABEL_STATUS, angka, rupiah, tanggal } from "./format";

export type Nota = Tables<"nota">;
export type NotaItem = Tables<"nota_item">;
export type Pelanggan = Tables<"pelanggan">;
export type Pengaturan = Tables<"pengaturan">;

export const TEMPLATE_WA = [
  { kunci: "nota_baru", judul: "Nota diterima" },
  { kunci: "diproses", judul: "Sedang diproses" },
  { kunci: "siap", judul: "Siap diambil" },
  { kunci: "siap_antar", judul: "Segera diantar" },
  { kunci: "tagihan", judul: "Ingatkan bayar" },
  { kunci: "belum_ambil", judul: "Belum diambil" },
  { kunci: "terima_kasih", judul: "Terima kasih" },
] as const;

export type KunciTemplate = (typeof TEMPLATE_WA)[number]["kunci"];

export function linkNota(token: string) {
  const asal = typeof window !== "undefined" ? window.location.origin : "";
  return `${asal}/n/${token}`;
}

export function rincianTeks(items: Pick<NotaItem, "nama_layanan" | "jumlah" | "satuan" | "subtotal">[]) {
  return items
    .map((i) => `• ${i.nama_layanan} ${angka(Number(i.jumlah))} ${LABEL_SATUAN[i.satuan]} = ${rupiah(i.subtotal ?? 0)}`)
    .join("\n");
}

export function isiTemplate(
  kunci: KunciTemplate,
  data: { nota: Nota; items: NotaItem[]; pelanggan: Pelanggan; pengaturan: Pengaturan },
) {
  const { nota, items, pelanggan, pengaturan } = data;
  const daftar = (pengaturan.template_wa ?? {}) as Record<string, string>;
  const teks = daftar[kunci] ?? "";
  const bayar =
    nota.status_bayar === "lunas"
      ? `Lunas${nota.metode_bayar ? " " + LABEL_METODE[nota.metode_bayar] : ""}`
      : "Belum dibayar";
  const nilai: Record<string, string> = {
    nama: pelanggan.nama.split(" ")[0],
    kode: nota.kode,
    rincian: rincianTeks(items),
    total: rupiah(nota.total),
    bayar,
    estimasi: nota.estimasi_selesai ? tanggal(nota.estimasi_selesai, { jam: true }) : "-",
    link: linkNota(nota.token),
    status: LABEL_STATUS[nota.status].toLowerCase(),
    stempel: String(pelanggan.stempel),
    target: String(pengaturan.target_stempel),
    ulasan: pengaturan.link_ulasan || pengaturan.link_maps,
  };
  return teks.replace(/\{(\w+)\}/g, (asli, k: string) => nilai[k] ?? asli);
}

export function linkWa(noWa: string, teks?: string) {
  return `https://wa.me/${noWa}${teks ? `?text=${encodeURIComponent(teks)}` : ""}`;
}

/** Template yang paling cocok untuk status nota sekarang. */
export function templateSaran(nota: Nota): KunciTemplate {
  if (nota.status === "siap") return nota.antar ? "siap_antar" : "siap";
  if (nota.status === "selesai") return nota.status_bayar === "belum" ? "tagihan" : "terima_kasih";
  if (nota.status === "dicuci" || nota.status === "disetrika") return "diproses";
  return "nota_baru";
}
