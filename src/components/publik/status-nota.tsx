"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { IkonWa } from "@/components/ikon";
import { IlustrasiTahap } from "./ilustrasi";
import { IkonLayanan } from "./ikon-laundry";
import { ALUR_STATUS, LABEL_SATUAN, LABEL_STATUS, angka, rupiah, tanggal, type StatusNota as Status } from "@/lib/format";

type Data = {
  kode: string;
  nama: string;
  status: Status;
  status_bayar: "belum" | "lunas";
  total: number;
  diskon: number;
  potongan_stempel?: number;
  express: boolean;
  antar: boolean;
  estimasi_selesai: string | null;
  dibuat_pada: string;
  selesai_pada: string | null;
  stempel: number;
  item: { nama: string; satuan: "kg" | "pcs" | "m2"; harga: number; jumlah: number; subtotal: number }[];
  riwayat: { status: Status; waktu: string }[];
};

const PESAN: Record<Status, string> = {
  diterima: "Cucianmu sudah kami terima dan menunggu giliran dicuci.",
  dicuci: "Cucianmu sedang dicuci dan dikeringkan.",
  disetrika: "Cucianmu sedang disetrika dan dilipat.",
  siap: "Cucianmu sudah selesai dan siap diambil.",
  selesai: "Cucianmu sudah diambil. Terima kasih!",
  batal: "Nota ini dibatalkan. Hubungi kami kalau ada pertanyaan.",
};

export function StatusNota({
  noWaToko,
  targetStempel,
  hadiah,
  qrisUrl,
  ketentuan,
}: {
  ketentuan?: string;
  noWaToko: string;
  targetStempel: number;
  hadiah: string;
  qrisUrl: string | null;
}) {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<Data | null | undefined>(undefined);
  const [galat, setGalat] = useState("");

  const muat = useCallback(async () => {
    setGalat("");
    const { data, error } = await createClient().rpc("cek_nota", { p_token: token });
    if (error) return setGalat(/fetch/i.test(error.message) ? "Tidak ada koneksi internet." : error.message);
    setData((data as Data | null) ?? null);
  }, [token]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    muat();
  }, [muat]);

  if (galat) {
    return (
      <div role="alert" className="grid gap-3 rounded-xl bg-danger-soft p-4 text-danger">
        <p className="font-bold">Status cucian gagal dimuat</p>
        <p className="text-sm">{galat}</p>
        <button className="btn-line justify-self-start" onClick={muat}>Coba lagi</button>
      </div>
    );
  }
  if (data === undefined) return <p role="status" className="py-10 text-center text-muted">Memuat status cucian...</p>;
  if (data === null) {
    return (
      <div className="grid gap-3 rounded-xl border border-dashed border-line p-6 text-center">
        <h1 className="text-xl font-bold">Nota tidak ditemukan</h1>
        <p className="text-muted">Link ini salah atau sudah tidak berlaku. Cek dengan nomor nota dan 4 angka terakhir nomor HP.</p>
        <Link href="/cek" className="btn-primary justify-self-center">Cek dengan nomor nota</Link>
      </div>
    );
  }

  const posisi = ALUR_STATUS.indexOf(data.status);
  const waktu = (s: Status) => data.riwayat.filter((r) => r.status === s).at(-1)?.waktu;
  const tanyaWa = `https://wa.me/${noWaToko}?text=${encodeURIComponent(`Halo Mecca Laundry, saya mau tanya nota ${data.kode}.`)}`;
  const siap = data.status === "siap";

  return (
    <div className="grid gap-4">
      <section aria-labelledby="h-status" className={`rounded-xl p-5 ${siap ? "bg-[#f2b233] text-[#3a2600]" : "bg-brand text-on-brand"}`}>
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold opacity-90">Halo Kak {data.nama} · {data.kode}</p>
            <h1 id="h-status" className="mt-1 text-3xl font-extrabold">{LABEL_STATUS[data.status]}</h1>
            <p className="mt-1">{PESAN[data.status]}</p>
          </div>
          <IlustrasiTahap tahap={data.status} className="size-24 shrink-0" />
        </div>
        {data.estimasi_selesai && data.status !== "selesai" && data.status !== "batal" && !siap && (
          <p className="mt-3 text-sm font-semibold">Perkiraan selesai: {tanggal(data.estimasi_selesai, { jam: true })}</p>
        )}
        {(data.express || data.antar) && (
          <p className="mt-2 text-sm font-semibold">{[data.express && "Express", data.antar && "Diantar ke rumah"].filter(Boolean).join(" · ")}</p>
        )}
      </section>

      {data.status !== "batal" && (
        <section aria-labelledby="h-tahap" className="card p-4">
          <h2 id="h-tahap" className="mb-3 font-bold">Perjalanan cucian</h2>
          <ol className="grid gap-0">
            {ALUR_STATUS.map((s, i) => {
              const lewat = i <= posisi;
              const w = waktu(s);
              return (
                <li key={s} className="grid grid-cols-[1.5rem_1fr] gap-3">
                  <span className="flex flex-col items-center">
                    <span aria-hidden className={`mt-1 size-4 shrink-0 rounded-full border-2 ${lewat ? "border-brand bg-brand" : "border-line bg-surface"}`} />
                    {i < ALUR_STATUS.length - 1 && <span aria-hidden className={`w-0.5 flex-1 ${i < posisi ? "bg-brand" : "bg-line"}`} />}
                  </span>
                  <span className="pb-4">
                    <span className={`block ${i === posisi ? "font-bold" : lewat ? "font-semibold" : "text-muted"}`}>
                      {LABEL_STATUS[s]}
                      <span className="sr-only">{lewat ? ", sudah" : ", belum"}</span>
                    </span>
                    {w && lewat && <span className="text-sm text-muted">{tanggal(w, { jam: true })}</span>}
                  </span>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      <section aria-labelledby="h-rincian" className="card">
        <div className="flex items-center justify-between gap-2 border-b border-line p-4">
          <h2 id="h-rincian" className="font-bold">Rincian</h2>
          {data.status_bayar === "lunas" ? (
            <span className="rounded-md bg-ok-soft px-2 py-0.5 text-xs font-bold text-ok">Lunas</span>
          ) : (
            <span className="rounded-md bg-accent-soft px-2 py-0.5 text-xs font-bold text-on-accent">Belum dibayar</span>
          )}
        </div>
        <ul className="divide-y divide-line">
          {data.item.map((i, n) => (
            <li key={n} className="flex items-center justify-between gap-3 px-4 py-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
                <IkonLayanan nama={i.nama} className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{i.nama}</span>
                <span className="text-sm text-muted tabular-nums">{angka(Number(i.jumlah))} {LABEL_SATUAN[i.satuan]} × {rupiah(i.harga)}</span>
              </span>
              <span className="font-semibold tabular-nums">{rupiah(i.subtotal)}</span>
            </li>
          ))}
        </ul>
        <dl className="grid gap-1 border-t border-line p-4">
          {(data.potongan_stempel ?? 0) > 0 && (
            <div className="flex justify-between text-sm"><dt className="text-muted">Tukar stempel</dt><dd className="tabular-nums">-{rupiah(data.potongan_stempel ?? 0)}</dd></div>
          )}
          {data.diskon > 0 && (
            <div className="flex justify-between text-sm"><dt className="text-muted">Diskon</dt><dd className="tabular-nums">-{rupiah(data.diskon)}</dd></div>
          )}
          <div className="flex justify-between text-lg font-extrabold"><dt>Total</dt><dd className="tabular-nums">{rupiah(data.total)}</dd></div>
        </dl>
      </section>

      {data.status_bayar === "belum" && data.status !== "batal" && (
        <section aria-labelledby="h-bayar" className="card grid gap-3 p-4">
          <h2 id="h-bayar" className="font-bold">Bayar {rupiah(data.total)}</h2>
          {qrisUrl ? (
            <>
              <p className="text-sm text-muted">Scan QRIS di bawah dengan aplikasi bank atau e-wallet, lalu kirim bukti bayar lewat WhatsApp.</p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qrisUrl} alt="Kode QRIS Mecca Laundry" width={280} height={280} className="mx-auto aspect-square w-full max-w-72 rounded-lg border border-line bg-white object-contain p-2" />
              <a href={qrisUrl} download className="btn-line">Simpan gambar QRIS</a>
            </>
          ) : (
            <p className="text-sm text-muted">Bayar tunai atau transfer saat mengambil cucian.</p>
          )}
          <a href={`https://wa.me/${noWaToko}?text=${encodeURIComponent(`Halo Mecca Laundry, saya sudah bayar nota ${data.kode} sebesar ${rupiah(data.total)}. Ini bukti bayarnya:`)}`} target="_blank" rel="noopener" className="btn-primary">
            <IkonWa className="size-5" /> Kirim bukti bayar
          </a>
        </section>
      )}

      <section aria-labelledby="h-stempel" className="card p-4">
        <div className="flex items-baseline justify-between">
          <h2 id="h-stempel" className="font-bold">Stempel kamu</h2>
          <span className="font-bold tabular-nums">{data.stempel}/{targetStempel}</span>
        </div>
        <div className="mt-3 h-3 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuemin={0} aria-valuemax={targetStempel} aria-valuenow={Math.min(data.stempel, targetStempel)} aria-label="Jumlah stempel">
          <div className="h-full rounded-full bg-brand" style={{ width: `${Math.min(100, (data.stempel / targetStempel) * 100)}%` }} />
        </div>
        <p className="mt-2 text-sm text-muted">
          {data.stempel >= targetStempel ? `Stempel penuh! Dapat ${hadiah} di cucian berikutnya.` : `${targetStempel - data.stempel} stempel lagi untuk dapat ${hadiah}.`}
        </p>
      </section>

      <div className="grid gap-2 sm:grid-cols-2">
        <a href={tanyaWa} target="_blank" rel="noopener" className="btn-line"><IkonWa className="size-5" /> Tanya lewat WA</a>
        <button className="btn-line" onClick={muat}>Perbarui status</button>
      </div>
      {ketentuan && (
        <p className="rounded-lg border border-line bg-surface p-3 text-sm">
          <b>Ketentuan:</b> {ketentuan}
        </p>
      )}
      <p className="text-center text-xs text-muted">Nota dibuat {tanggal(data.dibuat_pada, { jam: true })}. Simpan link ini untuk cek lagi nanti.</p>
    </div>
  );
}
