"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { useSesi } from "@/components/sesi";
import { IkonCetak, IkonWa } from "@/components/ikon";
import { ChipBayar, ChipStatus, Galat, Kepala, Memuat, Toast } from "@/components/ui";
import { FotoNota } from "@/components/foto-nota";
import { IlustrasiTahap } from "@/components/publik/ilustrasi";
import { IkonLayanan } from "@/components/publik/ikon-laundry";
import {
  ALUR_STATUS,
  LABEL_METODE,
  LABEL_SATUAN,
  LABEL_STATUS,
  angka,
  pesanError,
  rupiah,
  tampilWa,
  tanggal,
  type StatusNota,
} from "@/lib/format";
import { TEMPLATE_WA, isiTemplate, linkWa, templateSaran, type KunciTemplate, type Nota, type NotaItem, type Pelanggan } from "@/lib/wa";
import { cetak, strukLabel, strukNota } from "@/lib/printer";
import type { Enums, Tables, TablesUpdate } from "@/lib/supabase/database.types";

export default function Halaman() {
  return (
    <Suspense fallback={<Memuat />}>
      <DetailNota />
    </Suspense>
  );
}

type Data = { nota: Nota; items: NotaItem[]; pelanggan: Pelanggan; riwayat: Tables<"riwayat_status">[] };

function DetailNota() {
  const { id } = useParams<{ id: string }>();
  const baru = useSearchParams().get("baru") === "1";
  const { supabase, pengaturan, pemilik } = useSesi();
  const [data, setData] = useState<Data | null>(null);
  const [galat, setGalat] = useState("");
  const [toast, setToast] = useState<{ jenis: "ok" | "galat"; teks: string } | null>(null);
  const [sibuk, setSibuk] = useState("");
  const [saranWa, setSaranWa] = useState<KunciTemplate | null>(baru ? "nota_baru" : null);
  const [tanyaBayar, setTanyaBayar] = useState(false);
  const [metode, setMetode] = useState<Enums<"metode_bayar">>("tunai");

  const muat = useCallback(async () => {
    const nid = Number(id);
    const [n, i, r] = await Promise.all([
      supabase.from("nota").select("*, pelanggan(*)").eq("id", nid).maybeSingle(),
      supabase.from("nota_item").select("*").eq("nota_id", nid).order("id"),
      supabase.from("riwayat_status").select("*").eq("nota_id", nid).order("dibuat_pada"),
    ]);
    const err = n.error ?? i.error ?? r.error;
    if (err) return setGalat(err.message);
    if (!n.data) return setGalat("Nota tidak ditemukan.");
    const { pelanggan, ...nota } = n.data;
    setData({ nota, items: i.data ?? [], pelanggan: pelanggan as Pelanggan, riwayat: r.data ?? [] });
  }, [id, supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    muat();
  }, [muat]);

  async function ubah(perubahan: TablesUpdate<"nota">, pesanOk: string) {
    if (!data) return false;
    setSibuk("simpan");
    const { error } = await supabase.from("nota").update(perubahan).eq("id", data.nota.id);
    setSibuk("");
    if (error) {
      setToast({ jenis: "galat", teks: pesanError(error) });
      return false;
    }
    setToast({ jenis: "ok", teks: pesanOk });
    await muat();
    return true;
  }

  async function pindahStatus(s: StatusNota) {
    if (!data) return;
    if (s === "selesai" && data.nota.status_bayar === "belum") {
      setTanyaBayar(true);
      return;
    }
    const ok = await ubah({ status: s }, `Status diubah ke ${LABEL_STATUS[s]}`);
    if (ok) setSaranWa(s === "siap" ? (data.nota.antar ? "siap_antar" : "siap") : s === "selesai" ? "terima_kasih" : "diproses");
  }

  async function tandaiLunas(lalu?: StatusNota) {
    const ok = await ubah(
      { status_bayar: "lunas", metode_bayar: metode, ...(lalu ? { status: lalu } : {}) },
      lalu ? "Lunas dan sudah diambil" : "Nota ditandai lunas",
    );
    if (ok) {
      setTanyaBayar(false);
      if (lalu === "selesai") setSaranWa("terima_kasih");
    }
  }

  async function jalankanCetak(jenis: "nota" | "label") {
    if (!data || !pengaturan) return;
    setSibuk(jenis);
    try {
      const bytes = jenis === "nota" ? strukNota({ ...data, pengaturan }) : strukLabel(data);
      const cara = await cetak(bytes);
      setToast({ jenis: "ok", teks: cara === "bluetooth" ? "Terkirim ke printer" : "Dibuka di RawBT" });
    } catch (e) {
      const m = (e as Error).message;
      setToast({
        jenis: "galat",
        teks: /cancel|chooser/i.test(m) ? "Pemilihan printer dibatalkan." : `Gagal mencetak: ${m}. Cek printer menyala, atau atur di Lainnya, Printer.`,
      });
    } finally {
      setSibuk("");
    }
  }

  if (galat) return (<><Kepala judul="Nota" kembali="/admin/nota" /><Galat teks={galat} ulang={muat} /></>);
  if (!data || !pengaturan) return (<><Kepala judul="Nota" kembali="/admin/nota" /><Memuat /></>);

  const { nota, items, pelanggan, riwayat } = data;
  const posisi = ALUR_STATUS.indexOf(nota.status);
  const berikut = nota.status === "batal" ? [] : ALUR_STATUS.slice(posisi + 1);
  const subtotal = items.reduce((s, i) => s + (i.subtotal ?? 0), 0);
  const pesanWa = (k: KunciTemplate) => linkWa(pelanggan.no_wa, isiTemplate(k, { ...data, pengaturan }));

  return (
    <main className="pb-6">
      <Kepala judul={nota.kode} kembali="/admin/nota" />

      <div className="grid gap-4 p-4">
        {saranWa && (
          <div className="card grid gap-3 border-brand p-4">
            <p className="font-semibold">{baru && saranWa === "nota_baru" ? "Nota tersimpan. Kirim ke pelanggan?" : "Kabari pelanggan lewat WhatsApp?"}</p>
            <div className="grid grid-cols-2 gap-2">
              <a href={pesanWa(saranWa)} target="_blank" rel="noopener" className="btn-primary" onClick={() => setSaranWa(null)}>
                <IkonWa className="size-5" /> Kirim WA
              </a>
              {baru && saranWa === "nota_baru" ? (
                <button className="btn-line" onClick={() => jalankanCetak("nota")} disabled={sibuk === "nota"}>
                  <IkonCetak className="size-5" /> {sibuk === "nota" ? "Mencetak..." : "Cetak nota"}
                </button>
              ) : (
                <button className="btn-line" onClick={() => setSaranWa(null)}>
                  Nanti saja
                </button>
              )}
            </div>
          </div>
        )}

        <section className="card p-4" aria-label="Ringkasan">
          <div className="flex flex-wrap items-center gap-2">
            <ChipStatus status={nota.status} />
            <ChipBayar lunas={nota.status_bayar === "lunas"} />
            {nota.express && <span className="rounded-md bg-ink px-2 py-0.5 text-xs font-bold text-surface">Express</span>}
            {nota.antar && <span className="rounded-md bg-surface-2 px-2 py-0.5 text-xs font-bold">Diantar</span>}
          </div>
          <p className="mt-3 text-3xl font-extrabold tabular-nums">{rupiah(nota.total)}</p>
          <p className="text-sm text-muted">
            Masuk {tanggal(nota.dibuat_pada, { jam: true })}
            {nota.estimasi_selesai && <> · Selesai {tanggal(nota.estimasi_selesai, { jam: true })}</>}
          </p>
        </section>

        <section className="card flex items-center gap-3 p-4" aria-label="Pelanggan">
          <Link href={`/admin/pelanggan/${pelanggan.id}`} className="min-w-0 flex-1 hover:underline">
            <p className="truncate font-bold">{pelanggan.nama}</p>
            <p className="text-sm text-muted">
              {tampilWa(pelanggan.no_wa)} · stempel {pelanggan.stempel}/{pengaturan.target_stempel}
            </p>
          </Link>
          <a href={linkWa(pelanggan.no_wa)} target="_blank" rel="noopener" className="btn-soft px-3" aria-label={`Chat WhatsApp ${pelanggan.nama}`}>
            <IkonWa className="size-5" />
          </a>
        </section>

        {nota.status !== "batal" && (
          <section className="card p-4" aria-labelledby="h-status">
            <div className="mb-3 flex items-center gap-3">
              <span className="grid size-14 shrink-0 place-items-center rounded-full bg-brand">
                <IlustrasiTahap tahap={nota.status} className="size-12" />
              </span>
              <h2 id="h-status" className="font-bold">
                Status cucian
                <span className="block text-sm font-normal text-muted">Sekarang: {LABEL_STATUS[nota.status]}</span>
              </h2>
            </div>
            <ol className="mb-4 grid grid-cols-5 gap-1" aria-label="Tahapan">
              {ALUR_STATUS.map((s, i) => (
                <li key={s} className="text-center">
                  <span className={`block h-2 rounded-full ${i <= posisi ? "bg-brand" : "bg-line"}`} />
                  <span className={`mt-1 block text-[0.72rem] leading-tight ${i === posisi ? "font-bold text-ink" : "text-muted"}`}>{LABEL_STATUS[s]}</span>
                </li>
              ))}
            </ol>
            {berikut.length > 0 ? (
              <div className="grid gap-2">
                <button className="btn-primary min-h-12" onClick={() => pindahStatus(berikut[0])} disabled={sibuk === "simpan"}>
                  Tandai {LABEL_STATUS[berikut[0]].toLowerCase()}
                </button>
                {berikut.length > 1 && (
                  <div className="flex flex-wrap gap-2">
                    <span className="self-center text-sm text-muted">Lompat ke:</span>
                    {berikut.slice(1).map((s) => (
                      <button key={s} className="btn-line min-h-11 px-3 text-sm" onClick={() => pindahStatus(s)} disabled={sibuk === "simpan"}>
                        {LABEL_STATUS[s]}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted">Cucian sudah diambil {tanggal(nota.selesai_pada, { jam: true })}.</p>
            )}
          </section>
        )}

        {(nota.status_bayar === "belum" || tanyaBayar) && nota.status !== "batal" && (
          <section className="card grid gap-3 border-accent p-4" aria-labelledby="h-bayar">
            <h2 id="h-bayar" className="font-bold">
              {tanyaBayar ? "Nota ini belum dibayar" : "Pembayaran"}
            </h2>
            {tanyaBayar && <p className="text-sm text-muted">Terima pembayaran {rupiah(nota.total)} dulu sebelum cucian diambil?</p>}
            <div className="grid grid-cols-3 gap-2" role="group" aria-label="Cara bayar">
              {(Object.keys(LABEL_METODE) as Enums<"metode_bayar">[]).map((m) => (
                <button key={m} aria-pressed={metode === m} onClick={() => setMetode(m)} className={metode === m ? "btn-primary" : "btn-line"}>
                  {LABEL_METODE[m]}
                </button>
              ))}
            </div>
            <button className="btn-primary min-h-12" onClick={() => tandaiLunas(tanyaBayar ? "selesai" : undefined)} disabled={sibuk === "simpan"}>
              {tanyaBayar ? "Lunas dan sudah diambil" : `Tandai lunas ${rupiah(nota.total)}`}
            </button>
            {tanyaBayar && (
              <div className="grid grid-cols-2 gap-2">
                <button className="btn-line" onClick={() => setTanyaBayar(false)}>
                  Batal
                </button>
                <button
                  className="btn-line"
                  onClick={async () => {
                    if (await ubah({ status: "selesai" }, "Diambil, belum dibayar")) setTanyaBayar(false);
                  }}
                >
                  Diambil, bayar nanti
                </button>
              </div>
            )}
          </section>
        )}

        <section className="card" aria-labelledby="h-item">
          <h2 id="h-item" className="border-b border-line p-4 font-bold">
            Rincian
          </h2>
          <ul className="divide-y divide-line">
            {items.map((i) => (
              <li key={i.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand">
                  <IkonLayanan nama={i.nama_layanan} className="size-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{i.nama_layanan}</span>
                  <span className="text-sm text-muted tabular-nums">
                    {angka(Number(i.jumlah))} {LABEL_SATUAN[i.satuan]} × {rupiah(i.harga)}
                  </span>
                </span>
                <span className="shrink-0 font-semibold tabular-nums">{rupiah(i.subtotal)}</span>
              </li>
            ))}
          </ul>
          <dl className="grid gap-1 border-t border-line p-4 text-sm">
            {(nota.diskon > 0 || nota.potongan_stempel > 0) && (
              <>
                <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="tabular-nums">{rupiah(subtotal)}</dd></div>
                {nota.diskon > 0 && <div className="flex justify-between"><dt className="text-muted">Diskon</dt><dd className="tabular-nums">-{rupiah(nota.diskon)}</dd></div>}
                {nota.potongan_stempel > 0 && <div className="flex justify-between"><dt className="text-muted">Tukar stempel</dt><dd className="tabular-nums">-{rupiah(nota.potongan_stempel)}</dd></div>}
              </>
            )}
            <div className="flex justify-between text-base font-bold"><dt>Total</dt><dd className="tabular-nums">{rupiah(nota.total)}</dd></div>
            {nota.status_bayar === "lunas" && (
              <div className="flex justify-between"><dt className="text-muted">Dibayar</dt><dd>{nota.metode_bayar ? LABEL_METODE[nota.metode_bayar] : "-"}, {tanggal(nota.dibayar_pada, { jam: true })}</dd></div>
            )}
          </dl>
          {(nota.jumlah_item || nota.rincian_item || nota.catatan) && (
            <dl className="grid gap-2 border-t border-line p-4 text-sm">
              {nota.jumlah_item ? <div><dt className="text-muted">Jumlah potong</dt><dd>{nota.jumlah_item}</dd></div> : null}
              {nota.rincian_item && <div><dt className="text-muted">Rincian pakaian</dt><dd>{nota.rincian_item}</dd></div>}
              {nota.catatan && <div><dt className="text-muted">Catatan</dt><dd>{nota.catatan}</dd></div>}
            </dl>
          )}
        </section>

        <EditRak key={nota.rak} rak={nota.rak} simpan={(r) => ubah({ rak: r }, "Rak disimpan")} />

        <section className="card grid gap-3 p-4" aria-labelledby="h-cetak">
          <h2 id="h-cetak" className="font-bold">
            Cetak
          </h2>
          <div className="grid grid-cols-2 gap-2">
            <button className="btn-line" onClick={() => jalankanCetak("nota")} disabled={!!sibuk}>
              <IkonCetak className="size-5" /> {sibuk === "nota" ? "Mencetak..." : "Nota"}
            </button>
            <button className="btn-line" onClick={() => jalankanCetak("label")} disabled={!!sibuk}>
              <IkonCetak className="size-5" /> {sibuk === "label" ? "Mencetak..." : "Label kantong"}
            </button>
          </div>
        </section>

        <section className="card p-4" aria-labelledby="h-wa">
          <h2 id="h-wa" className="mb-3 font-bold">
            Kirim pesan WhatsApp
          </h2>
          <ul className="grid grid-cols-2 gap-2">
            {TEMPLATE_WA.map((t) => (
              <li key={t.kunci}>
                <a
                  href={pesanWa(t.kunci)}
                  target="_blank"
                  rel="noopener"
                  className={`${t.kunci === templateSaran(nota) ? "btn-soft" : "btn-line"} w-full text-sm`}
                >
                  {t.judul}
                </a>
              </li>
            ))}
          </ul>
        </section>

        <FotoNota notaId={nota.id} />

        <section className="card p-4" aria-labelledby="h-riwayat">
          <h2 id="h-riwayat" className="mb-3 font-bold">
            Riwayat
          </h2>
          <ol className="grid gap-2 text-sm">
            {riwayat.map((r) => (
              <li key={r.id} className="flex justify-between gap-3">
                <span>{LABEL_STATUS[r.status]}</span>
                <span className="text-muted tabular-nums">{tanggal(r.dibuat_pada, { jam: true })}</span>
              </li>
            ))}
          </ol>
        </section>

        {pemilik && nota.status !== "batal" && nota.status !== "selesai" && (
          <button
            className="btn-danger"
            onClick={() => {
              if (confirm(`Batalkan nota ${nota.kode}? Nota tetap tersimpan dengan status batal.`)) ubah({ status: "batal" }, "Nota dibatalkan");
            }}
          >
            Batalkan nota
          </button>
        )}
      </div>

      <Toast pesan={toast} tutup={() => setToast(null)} />
    </main>
  );
}

function EditRak({ rak, simpan }: { rak: string; simpan: (r: string) => Promise<boolean> }) {
  const [nilai, setNilai] = useState(rak);
  return (
    <form
      className="card flex items-end gap-2 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        simpan(nilai.trim());
      }}
    >
      <div className="flex-1">
        <label htmlFor="rak" className="label">
          Rak / kantong
        </label>
        <input id="rak" className="field" value={nilai} onChange={(e) => setNilai(e.target.value)} placeholder="Misal A3" />
      </div>
      <button className="btn-line" disabled={nilai.trim() === rak}>
        Simpan
      </button>
    </form>
  );
}
