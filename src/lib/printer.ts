"use client";

import type { Nota, NotaItem, Pelanggan, Pengaturan } from "./wa";
import { LABEL_METODE, LABEL_SATUAN, angka, tampilWa } from "./format";
import { linkNota } from "./wa";

// Printer BP-ECO58D (nama Bluetooth RPP02N), kertas 58 mm = 32 karakter per baris.
const LEBAR = 32;

const LAYANAN_BLE = [
  0x18f0,
  "e7810a71-73ae-499d-8c15-faa9aef0c3f2",
  0xff00,
  0xffe0,
  "49535343-fe7d-4ae5-8fa9-9fafd205e455",
];

/* ---------- ESC/POS ---------- */

class Struk {
  private b: number[] = [];

  raw(...n: number[]) {
    this.b.push(...n);
    return this;
  }
  init() {
    return this.raw(0x1b, 0x40);
  }
  tengah() {
    return this.raw(0x1b, 0x61, 1);
  }
  kiri() {
    return this.raw(0x1b, 0x61, 0);
  }
  tebal(on: boolean) {
    return this.raw(0x1b, 0x45, on ? 1 : 0);
  }
  /** 0 normal, 1 tinggi 2x, 2 lebar+tinggi 2x */
  ukuran(n: 0 | 1 | 2) {
    return this.raw(0x1d, 0x21, n === 0 ? 0x00 : n === 1 ? 0x01 : 0x11);
  }
  teks(s: string) {
    for (const ch of ascii(s)) this.b.push(ch.charCodeAt(0));
    return this;
  }
  baris(s = "") {
    return this.teks(s).raw(0x0a);
  }
  garis(ch = "-") {
    return this.baris(ch.repeat(LEBAR));
  }
  kiriKanan(kiri: string, kanan: string, lebar = LEBAR) {
    const ruang = lebar - kanan.length;
    const potongan = bungkus(kiri, ruang - 1);
    potongan.forEach((p, i) => {
      if (i === potongan.length - 1) this.baris(p.padEnd(ruang) + kanan);
      else this.baris(p);
    });
    return this;
  }
  paragraf(s: string, lebar = LEBAR) {
    bungkus(s, lebar).forEach((p) => this.baris(p));
    return this;
  }
  /** Teks putih di atas hitam (GS B), untuk penanda penting. */
  terbalik(on: boolean) {
    return this.raw(0x1d, 0x42, on ? 1 : 0);
  }
  qr(data: string, modul = 6) {
    const isi = Array.from(new TextEncoder().encode(data));
    const pl = isi.length + 3;
    this.raw(0x1d, 0x28, 0x6b, 4, 0, 0x31, 0x41, 0x32, 0x00); // model 2
    this.raw(0x1d, 0x28, 0x6b, 3, 0, 0x31, 0x43, modul); // ukuran modul
    this.raw(0x1d, 0x28, 0x6b, 3, 0, 0x31, 0x45, 0x31); // koreksi M
    this.raw(0x1d, 0x28, 0x6b, pl & 0xff, pl >> 8, 0x31, 0x50, 0x30, ...isi);
    this.raw(0x1d, 0x28, 0x6b, 3, 0, 0x31, 0x51, 0x30); // cetak
    return this;
  }
  feed(n = 3) {
    return this.raw(0x1b, 0x64, n);
  }
  bytes() {
    return new Uint8Array(this.b);
  }
}

function ascii(s: string) {
  return s
    .replace(/²/g, "2")
    .replace(/[•·]/g, "-")
    .replace(/[–—]/g, "-")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .normalize("NFD")
    .replace(/[^\x20-\x7e]/g, "");
}

function bungkus(s: string, lebar: number) {
  const kata = ascii(s).split(/\s+/).filter(Boolean);
  const hasil: string[] = [];
  let sekarang = "";
  for (const k of kata) {
    let w = k;
    while (w.length > lebar) {
      if (sekarang) {
        hasil.push(sekarang);
        sekarang = "";
      }
      hasil.push(w.slice(0, lebar));
      w = w.slice(lebar);
    }
    if (!sekarang) sekarang = w;
    else if ((sekarang + " " + w).length <= lebar) sekarang += " " + w;
    else {
      hasil.push(sekarang);
      sekarang = w;
    }
  }
  if (sekarang || hasil.length === 0) hasil.push(sekarang);
  return hasil;
}

const uang = (n: number) => new Intl.NumberFormat("id-ID").format(Math.round(n));

function waktu(iso: string) {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

/** pelan: potongan 20 byte dan menunggu printer (paling stabil); cepat: potongan 100 byte. */
export type Kecepatan = "pelan" | "sedang" | "cepat";
export type OpsiCetak = { qr: boolean; salinan: number; kecepatan: Kecepatan };

export function opsiCetak(): OpsiCetak {
  try {
    const o = JSON.parse(localStorage.getItem("mecca-cetak") ?? "{}");
    return {
      qr: o.qr ?? true,
      salinan: Math.min(Math.max(Number(o.salinan) || 1, 1), 3),
      kecepatan: ["pelan", "sedang", "cepat"].includes(o.kecepatan) ? o.kecepatan : "pelan",
    };
  } catch {
    return { qr: true, salinan: 1, kecepatan: "pelan" };
  }
}

export function simpanOpsiCetak(o: OpsiCetak) {
  try {
    localStorage.setItem("mecca-cetak", JSON.stringify(o));
  } catch {
    /* penyimpanan browser tidak tersedia */
  }
}

export function strukNota(d: {
  nota: Nota;
  items: NotaItem[];
  pelanggan: Pelanggan;
  pengaturan: Pengaturan;
}) {
  const { nota, items, pelanggan, pengaturan } = d;
  const { qr, salinan } = opsiCetak();
  const s = new Struk().init();

  for (let c = 0; c < salinan; c++) {
    s.tengah().tebal(true).ukuran(2).baris(pengaturan.nama_toko.toUpperCase()).ukuran(0).tebal(false);
    if (pengaturan.tagline) s.baris(pengaturan.tagline);
    s.paragraf(pengaturan.alamat);
    s.baris(`WA ${tampilWa(pengaturan.no_wa)}`);
    s.kiri().garis();
    s.kiriKanan("Nota", nota.kode);
    s.kiriKanan("Masuk", waktu(nota.dibuat_pada));
    if (nota.estimasi_selesai) s.kiriKanan("Selesai", waktu(nota.estimasi_selesai));
    s.kiriKanan("Nama", pelanggan.nama);
    s.kiriKanan("WA", tampilWa(pelanggan.no_wa));
    if (nota.rak) s.kiriKanan("Rak", nota.rak);
    if (nota.express || nota.antar) {
      s.tebal(true)
        .baris([nota.express ? "EXPRESS" : "", nota.antar ? "DIANTAR" : ""].filter(Boolean).join(" / "))
        .tebal(false);
    }
    s.garis();
    let subtotal = 0;
    for (const i of items) {
      subtotal += i.subtotal ?? 0;
      s.paragraf(i.nama_layanan);
      s.kiriKanan(`  ${angka(Number(i.jumlah))} ${LABEL_SATUAN[i.satuan]} x ${uang(i.harga)}`, uang(i.subtotal ?? 0));
    }
    if (nota.jumlah_item) s.baris(`  Jumlah potong: ${nota.jumlah_item}`);
    if (nota.rincian_item) s.paragraf(`  ${nota.rincian_item}`);
    s.garis();
    if (nota.diskon > 0 || nota.potongan_stempel > 0) {
      s.kiriKanan("Subtotal", uang(subtotal));
      if (nota.diskon > 0) s.kiriKanan("Diskon", "-" + uang(nota.diskon));
      if (nota.potongan_stempel > 0) s.kiriKanan("Tukar stempel", "-" + uang(nota.potongan_stempel));
    }
    s.tebal(true).ukuran(1).kiriKanan("TOTAL", "Rp" + uang(nota.total)).ukuran(0).tebal(false).baris();
    s.tengah().tebal(true);
    s.baris(
      nota.status_bayar === "lunas"
        ? `LUNAS${nota.metode_bayar ? " - " + LABEL_METODE[nota.metode_bayar] : ""}`
        : "BELUM DIBAYAR",
    );
    s.tebal(false);
    if (nota.catatan) s.kiri().paragraf("Catatan: " + nota.catatan).tengah();
    s.garis();
    if (qr) {
      s.qr(linkNota(nota.token)).baris().baris("Scan untuk cek status cucian");
    } else {
      s.paragraf(`Cek status: ${linkNota(nota.token)}`);
    }
    s.baris("Terima kasih").baris(`Stempel: ${pelanggan.stempel}/${pengaturan.target_stempel}`);
    if (pengaturan.ketentuan_nota) s.garis().paragraf(pengaturan.ketentuan_nota);
    // Beri ruang kosong supaya baris terakhir tidak jatuh di pisau sobek printer.
    s.feed(6);
  }
  return s.bytes();
}

const tanggalPendek = (iso: string) =>
  new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));

/** Label untuk ditempel di kantong cucian: dibaca dari jauh oleh karyawan saat mencari kantong. */
export function strukLabel(d: { nota: Nota; pelanggan: Pelanggan; items?: NotaItem[] }) {
  const { nota, pelanggan, items = [] } = d;
  const { qr } = opsiCetak();
  const s = new Struk().init().tengah();

  s.tebal(true).baris("MECCA LAUNDRY").tebal(false).garis("=");

  // Nomor nota dan nama: paling besar, untuk dicari dari rak.
  s.tebal(true).ukuran(2).baris(nota.kode).ukuran(1).paragraf(pelanggan.nama.toUpperCase()).ukuran(0).tebal(false);
  s.baris(tampilWa(pelanggan.no_wa));

  const tanda = [nota.express && " EXPRESS ", nota.antar && " ANTAR "].filter(Boolean) as string[];
  if (tanda.length) {
    s.baris().tebal(true).ukuran(1).terbalik(true).teks(tanda.join(" ")).terbalik(false).raw(0x0a).ukuran(0).tebal(false);
  }

  s.kiri().garis();
  for (const i of items) {
    s.kiriKanan(i.nama_layanan, `${angka(Number(i.jumlah))} ${LABEL_SATUAN[i.satuan]}`);
  }
  if (nota.jumlah_item) s.kiriKanan("Jumlah potong", `${nota.jumlah_item} pcs`);
  if (nota.rincian_item) s.paragraf(nota.rincian_item);
  s.garis();

  s.kiriKanan("Masuk", tanggalPendek(nota.dibuat_pada));
  if (nota.estimasi_selesai) s.tebal(true).kiriKanan("Selesai", tanggalPendek(nota.estimasi_selesai)).tebal(false);
  if (nota.rak) s.tebal(true).kiriKanan("Rak", nota.rak).tebal(false);
  s.kiriKanan("Bayar", nota.status_bayar === "lunas" ? "LUNAS" : `BELUM Rp${uang(nota.total)}`);

  if (nota.antar && pelanggan.alamat) {
    s.garis().tebal(true).baris("Antar ke:").tebal(false).paragraf(pelanggan.alamat);
  }
  if (nota.catatan) {
    s.garis().tebal(true).baris("Catatan:").tebal(false).paragraf(nota.catatan);
  }

  s.garis().tengah();
  if (qr) s.qr(linkNota(nota.token), 4).baris();
  s.baris("- - - - potong di sini - - - -");
  return s.feed(6).bytes();
}

export function strukTes() {
  return new Struk()
    .init()
    .tengah()
    .tebal(true)
    .ukuran(2)
    .baris("MECCA")
    .ukuran(0)
    .tebal(false)
    .baris("Tes printer berhasil")
    .kiri()
    .garis()
    .kiriKanan("Kiri", "Kanan")
    .garis("=")
    .feed(6)
    .bytes();
}

/* ---------- Web Bluetooth ---------- */

type Karakteristik = {
  properties: { write: boolean; writeWithoutResponse: boolean };
  writeValueWithoutResponse(v: BufferSource): Promise<void>;
  writeValueWithResponse(v: BufferSource): Promise<void>;
};
type Perangkat = {
  name?: string;
  gatt?: {
    connected: boolean;
    connect(): Promise<{
      getPrimaryServices(): Promise<{ uuid?: string; getCharacteristics(): Promise<Karakteristik[]> }[]>;
    }>;
  };
};
type BluetoothNav = {
  requestDevice(o: unknown): Promise<Perangkat>;
  getDevices?: () => Promise<Perangkat[]>;
};

let perangkat: Perangkat | null = null;
let tulis: Karakteristik | null = null;

function bt(): BluetoothNav | null {
  return (navigator as unknown as { bluetooth?: BluetoothNav }).bluetooth ?? null;
}

export function bluetoothTersedia() {
  return typeof navigator !== "undefined" && bt() !== null;
}

export function namaPrinter() {
  return perangkat?.name ?? null;
}

// Urutan layanan yang dicoba: layanan cetak RPP02N dulu, baru yang umum.
const PRIORITAS = ["000018f0", "e7810a71", "49535343", "0000ff00", "0000ffe0"];

async function siapkan(p: Perangkat) {
  const server = await p.gatt!.connect();
  const daftar = await server.getPrimaryServices();
  const urut = [...daftar].sort((a, b) => {
    const ia = PRIORITAS.findIndex((x) => a.uuid?.startsWith(x));
    const ib = PRIORITAS.findIndex((x) => b.uuid?.startsWith(x));
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });
  for (const layanan of urut) {
    for (const k of await layanan.getCharacteristics()) {
      if (k.properties.writeWithoutResponse || k.properties.write) {
        perangkat = p;
        tulis = k;
        return;
      }
    }
  }
  throw new Error("Printer tersambung, tapi jalur cetaknya tidak ditemukan.");
}

export async function hubungkanPrinter() {
  const nav = bt();
  if (!nav) throw new Error("Browser ini tidak mendukung Bluetooth. Pakai Chrome di Android, atau cetak lewat RawBT.");
  const p = await nav.requestDevice({
    filters: [{ namePrefix: "RPP" }, { namePrefix: "BP" }, { services: [0x18f0] }],
    optionalServices: LAYANAN_BLE,
  });
  await siapkan(p);
  return p.name ?? "Printer";
}

async function pastikanTersambung() {
  if (perangkat?.gatt?.connected && tulis) return;
  if (perangkat) return siapkan(perangkat);
  const nav = bt();
  const kenal = nav?.getDevices ? await nav.getDevices().catch(() => []) : [];
  const cocok = kenal.find((d) => /^(RPP|BP)/i.test(d.name ?? ""));
  if (cocok) return siapkan(cocok);
  await hubungkanPrinter();
}

const ATURAN: Record<Kecepatan, { potong: number; jeda: number }> = {
  pelan: { potong: 20, jeda: 20 },
  sedang: { potong: 60, jeda: 25 },
  cepat: { potong: 120, jeda: 30 },
};

const tidur = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Kirim data sedikit demi sedikit. Printer murah memorinya kecil: kalau dibanjiri,
 * ia memutus Bluetooth di tengah struk. Bila putus, sambung ulang dan lanjutkan dari potongan terakhir.
 */
/** Kirim satu potongan; kalau Bluetooth HP macet lebih dari 4 detik, anggap gagal supaya bisa disambung ulang. */
async function kirimPotongan(k: Karakteristik, bagian: Uint8Array<ArrayBuffer>, jeda: number) {
  const kirim = k.properties.write ? k.writeValueWithResponse(bagian) : k.writeValueWithoutResponse(bagian);
  await Promise.race([
    kirim,
    new Promise((_, gagal) => setTimeout(() => gagal(new Error("Printer tidak menjawab")), 4000)),
  ]);
  // Balasan printer sudah menahan laju; jeda hanya dipakai saat menulis tanpa balasan.
  if (!k.properties.write) await tidur(jeda);
}

async function jalankanCetak(data: Uint8Array) {
  await pastikanTersambung();
  const { potong, jeda } = ATURAN[opsiCetak().kecepatan];
  // Printer butuh jeda setelah tersambung dan setelah perintah reset (ESC @);
  // tanpa jeda ini, beberapa byte pertama hilang dan judul struk tercetak rusak.
  await tidur(400);
  let i = 0;
  if (data[0] === 0x1b && data[1] === 0x40) {
    await kirimPotongan(tulis!, data.slice(0, 2), jeda);
    await tidur(300);
    i = 2;
  }
  let ulang = 0;
  while (i < data.length) {
    const bagian = data.slice(i, i + potong);
    try {
      await kirimPotongan(tulis!, bagian, jeda);
      i += bagian.length;
      ulang = 0;
    } catch (e) {
      if (ulang >= 3) {
        throw new Error(
          `Sambungan printer putus di tengah cetak (${Math.round((i / data.length) * 100)}%). Dekatkan HP ke printer, cek baterai printer, lalu coba lagi.`,
        );
      }
      ulang++;
      await tidur(600 * ulang);
      if (!perangkat) throw e;
      try {
        await siapkan(perangkat);
      } catch {
        /* dicoba lagi di putaran berikutnya */
      }
    }
  }
  // Beri waktu printer menghabiskan isi memorinya sebelum cetakan berikutnya.
  await tidur(800);
}

// Antrean: cetakan dikirim satu per satu. Tanpa ini, tombol yang tertekan dua kali
// (atau nota lalu label) membuat dua aliran data bercampur dan struk tercetak putus-putus.
let antrean: Promise<unknown> = Promise.resolve();
let menunggu = 0;

export function jumlahAntrean() {
  return menunggu;
}

export function cetakBluetooth(data: Uint8Array) {
  menunggu++;
  const tugas = antrean.then(() => jalankanCetak(data));
  antrean = tugas.catch(() => {}).finally(() => menunggu--);
  return tugas;
}

/** Info untuk membandingkan HP satu dengan lainnya di halaman Printer. */
export function infoPrinter() {
  return {
    nama: perangkat?.name ?? null,
    tersambung: !!perangkat?.gatt?.connected,
    cara: tulis ? (tulis.properties.write ? "dengan balasan (stabil)" : "tanpa balasan") : null,
    kecepatan: opsiCetak().kecepatan,
  };
}

/* ---------- RawBT (cadangan) ---------- */

export function cetakRawBT(data: Uint8Array) {
  let biner = "";
  data.forEach((b) => (biner += String.fromCharCode(b)));
  const b64 = btoa(biner);
  window.location.href = `intent:base64,${b64}#Intent;scheme=rawbt;package=ru.a402d.rawbtprinter;end;`;
}

export async function cetak(data: Uint8Array) {
  if (bluetoothTersedia()) {
    await cetakBluetooth(data);
    return "bluetooth" as const;
  }
  cetakRawBT(data);
  return "rawbt" as const;
}

/** Ubah pesan error Bluetooth (bahasa Inggris teknis) menjadi petunjuk yang jelas. */
export function pesanPrinter(e: unknown) {
  const m = (e as Error)?.message ?? String(e);
  if (/cancel|chooser/i.test(m)) return "Pemilihan printer dibatalkan. Tekan cetak lagi lalu pilih RPP02N.";
  if (/bluetooth adapter|adapter not available|bluetooth is (off|disabled)/i.test(m))
    return "Bluetooth HP mati. Nyalakan Bluetooth, lalu tekan cetak lagi.";
  if (/no longer in range|out of range|not found|no devices/i.test(m))
    return "Printer tidak ditemukan. Pastikan printer menyala dan dekat dengan HP, lalu coba lagi.";
  if (/gatt|disconnected|network ?error|connection/i.test(m) || /tidak menjawab/i.test(m))
    return "Sambungan ke printer terputus. Matikan lalu nyalakan printer, tekan Sambungkan di Lainnya, Printer, lalu cetak lagi.";
  if (/security|permission|not allowed|user gesture/i.test(m))
    return "HP belum mengizinkan Bluetooth untuk aplikasi ini. Izinkan saat diminta, lalu coba lagi.";
  if (/tidak mendukung bluetooth/i.test(m)) return m;
  if (/putus di tengah cetak/i.test(m)) return m;
  return `Gagal mencetak. Coba matikan dan nyalakan printer, lalu cetak lagi. (Kode: ${m.slice(0, 80)})`;
}
