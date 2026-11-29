"use client";

import { useState } from "react";
import { useSesi } from "@/components/sesi";
import { KhususPemilik } from "@/components/khusus-pemilik";
import { Kepala, Toast } from "@/components/ui";
import { normalWa, pesanError, rupiah, tampilWa, waValid } from "@/lib/format";
import { TEMPLATE_WA } from "@/lib/wa";
import { segarkanWebsite } from "@/app/actions";
import type { Tables } from "@/lib/supabase/database.types";

const HARI = ["senin", "selasa", "rabu", "kamis", "jumat", "sabtu", "minggu"] as const;
type Jam = Record<string, { buka: string; tutup: string } | null>;

export default function Halaman() {
  return (
    <KhususPemilik judul="Pengaturan toko">
      <Pengaturan />
    </KhususPemilik>
  );
}

function Pengaturan() {
  const { supabase, pengaturan, muat } = useSesi();
  const p = pengaturan as Tables<"pengaturan">;
  const [isi, setIsi] = useState({
    nama_toko: p.nama_toko,
    tagline: p.tagline,
    alamat: p.alamat,
    no_wa: tampilWa(p.no_wa),
    link_maps: p.link_maps,
    link_ulasan: p.link_ulasan,
    target_stempel: String(p.target_stempel),
    nilai_hadiah: String(p.nilai_hadiah ?? 10000),
    gratis_antar_km: String(p.gratis_antar_km),
    ongkir_per_km: String(p.ongkir_per_km),
  });
  const [ketentuan, setKetentuan] = useState(p.ketentuan_nota ?? "");
  const [jam, setJam] = useState<Jam>((p.jam_buka ?? {}) as Jam);
  const [template, setTemplate] = useState<Record<string, string>>((p.template_wa ?? {}) as Record<string, string>);
  const [proses, setProses] = useState(false);
  const [qris, setQris] = useState(false);
  const [toast, setToast] = useState<{ jenis: "ok" | "galat"; teks: string } | null>(null);

  const set = (k: keyof typeof isi) => (e: React.ChangeEvent<HTMLInputElement>) => setIsi({ ...isi, [k]: e.target.value });

  async function simpan(e: React.FormEvent) {
    e.preventDefault();
    if (!waValid(isi.no_wa)) return setToast({ jenis: "galat", teks: "Nomor WA toko tidak valid." });
    setProses(true);
    const { error } = await supabase
      .from("pengaturan")
      .update({
        nama_toko: isi.nama_toko.trim(),
        tagline: isi.tagline.trim(),
        alamat: isi.alamat.trim(),
        no_wa: normalWa(isi.no_wa),
        link_maps: isi.link_maps.trim(),
        link_ulasan: isi.link_ulasan.trim(),
        target_stempel: Math.max(1, Number(isi.target_stempel) || 10),
        nilai_hadiah: Number(isi.nilai_hadiah) || 0,
        hadiah_stempel: `Potongan ${rupiah(Number(isi.nilai_hadiah) || 0)}`,
        gratis_antar_km: Number(isi.gratis_antar_km.replace(",", ".")) || 0,
        ongkir_per_km: Number(isi.ongkir_per_km) || 0,
        jam_buka: jam,
        template_wa: template,
        ketentuan_nota: ketentuan.trim(),
      })
      .eq("id", 1);
    setProses(false);
    if (error) return setToast({ jenis: "galat", teks: pesanError(error) });
    segarkanWebsite().catch(() => {});
    await muat();
    setToast({ jenis: "ok", teks: "Pengaturan disimpan" });
  }

  async function unggahQris(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setQris(true);
    const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const path = `qris-${Date.now()}.${ext}`;
    const up = await supabase.storage.from("aset").upload(path, file, { contentType: file.type });
    const upd = up.error ? null : await supabase.from("pengaturan").update({ qris_path: path }).eq("id", 1);
    setQris(false);
    const err = up.error ?? upd?.error;
    if (err) return setToast({ jenis: "galat", teks: pesanError(err) });
    segarkanWebsite().catch(() => {});
    await muat();
    setToast({ jenis: "ok", teks: "Gambar QRIS disimpan" });
  }

  const urlQris = p.qris_path ? supabase.storage.from("aset").getPublicUrl(p.qris_path).data.publicUrl : null;

  const teks = (id: keyof typeof isi, label: string, opsi?: { ket?: string; mode?: "numeric" | "decimal" | "tel" | "url" }) => (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <input id={id} className="field" value={isi[id]} onChange={set(id)} inputMode={opsi?.mode} />
      {opsi?.ket && <p className="mt-1 text-xs text-muted">{opsi.ket}</p>}
    </div>
  );

  return (
    <main className="pb-6">
      <Kepala judul="Pengaturan toko" kembali="/admin/lainnya" />
      <form onSubmit={simpan} className="grid gap-4 p-4">
        <section className="card grid gap-3 p-4" aria-labelledby="h-toko">
          <h2 id="h-toko" className="font-bold">Toko</h2>
          {teks("nama_toko", "Nama toko")}
          {teks("tagline", "Tagline", { ket: "Tampil di nota dan website" })}
          {teks("alamat", "Alamat")}
          {teks("no_wa", "Nomor WA toko", { mode: "tel" })}
          {teks("link_maps", "Link Google Maps", { mode: "url" })}
          {teks("link_ulasan", "Link ulasan Google", { mode: "url", ket: "Dari Google Business Profile, menu Minta ulasan. Kosong = pakai link Maps." })}
        </section>

        <section className="card grid gap-3 p-4" aria-labelledby="h-ketentuan">
          <h2 id="h-ketentuan" className="font-bold">Ketentuan di nota</h2>
          <div>
            <label htmlFor="ketentuan" className="label">Dicetak di struk dan tampil di halaman status cucian</label>
            <textarea id="ketentuan" rows={3} maxLength={400} className="field text-sm" value={ketentuan} onChange={(e) => setKetentuan(e.target.value)} placeholder="Kosongkan kalau tidak ingin dicetak" />
            <p className="mt-1 text-xs text-muted">{ketentuan.length}/400 karakter. Semakin pendek, semakin hemat kertas.</p>
          </div>
        </section>

        <section className="card grid gap-3 p-4" aria-labelledby="h-jam">
          <h2 id="h-jam" className="font-bold">Jam buka</h2>
          {HARI.map((h) => {
            const j = jam[h];
            return (
              <div key={h} className="grid grid-cols-[5.5rem_1fr] items-center gap-2">
                <label className="flex min-h-11 items-center gap-2 font-semibold capitalize">
                  <input type="checkbox" className="size-5 accent-[var(--brand)]" checked={!!j} onChange={(e) => setJam({ ...jam, [h]: e.target.checked ? { buka: "07:00", tutup: "21:30" } : null })} />
                  {h}
                </label>
                {j ? (
                  <div className="flex items-center gap-2">
                    <input type="time" aria-label={`Buka hari ${h}`} className="field min-w-0" value={j.buka} onChange={(e) => setJam({ ...jam, [h]: { ...j, buka: e.target.value } })} />
                    <span aria-hidden>-</span>
                    <input type="time" aria-label={`Tutup hari ${h}`} className="field min-w-0" value={j.tutup} onChange={(e) => setJam({ ...jam, [h]: { ...j, tutup: e.target.value } })} />
                  </div>
                ) : (
                  <span className="text-sm text-muted">Tutup</span>
                )}
              </div>
            );
          })}
        </section>

        <section className="card grid gap-3 p-4" aria-labelledby="h-stempel">
          <h2 id="h-stempel" className="font-bold">Stempel dan antar</h2>
          <div className="grid grid-cols-2 gap-3">
            {teks("target_stempel", "Target stempel", { mode: "numeric" })}
            {teks("gratis_antar_km", "Gratis antar (km)", { mode: "decimal" })}
          </div>
          {teks("nilai_hadiah", "Potongan saat stempel penuh (Rp)", { mode: "numeric", ket: "Dipotong otomatis dari nota saat pelanggan menukar stempel." })}
          {teks("ongkir_per_km", "Ongkir per km setelahnya (Rp)", { mode: "numeric" })}
        </section>

        <section className="card grid gap-3 p-4" aria-labelledby="h-qris">
          <h2 id="h-qris" className="font-bold">QRIS</h2>
          {urlQris ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={urlQris} alt="QRIS toko" width={240} height={240} className="mx-auto aspect-square w-60 rounded-lg border border-line object-contain" />
          ) : (
            <p className="text-sm text-muted">Belum ada gambar QRIS. Unggah foto QRIS dari bank atau e-wallet supaya pelanggan bisa bayar dari halaman status nota.</p>
          )}
          <label className="btn-soft">
            {qris ? "Mengunggah..." : urlQris ? "Ganti gambar QRIS" : "Unggah gambar QRIS"}
            <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={unggahQris} disabled={qris} />
          </label>
        </section>

        <section className="card grid gap-3 p-4" aria-labelledby="h-template">
          <h2 id="h-template" className="font-bold">Template pesan WA</h2>
          <p className="text-xs text-muted">
            Kata dalam kurung kurawal diganti otomatis: {"{nama} {kode} {rincian} {total} {bayar} {estimasi} {link} {status} {stempel} {target} {ulasan}"}
          </p>
          {TEMPLATE_WA.map((t) => (
            <div key={t.kunci}>
              <label htmlFor={`t-${t.kunci}`} className="label">{t.judul}</label>
              <textarea id={`t-${t.kunci}`} rows={4} className="field text-sm" value={template[t.kunci] ?? ""} onChange={(e) => setTemplate({ ...template, [t.kunci]: e.target.value })} />
            </div>
          ))}
        </section>

        <button className="btn-primary sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] min-h-12 shadow-lg" disabled={proses}>
          {proses ? "Menyimpan..." : "Simpan pengaturan"}
        </button>
      </form>
      <Toast pesan={toast} tutup={() => setToast(null)} />
    </main>
  );
}
