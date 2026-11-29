"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useSesi } from "@/components/sesi";
import { IkonWa } from "@/components/ikon";
import { ChipBayar, ChipStatus, Galat, Kepala, Memuat, Toast } from "@/components/ui";
import { normalWa, pesanError, rupiah, tampilWa, tanggal, waValid, type StatusNota } from "@/lib/format";
import { linkWa } from "@/lib/wa";
import type { Tables } from "@/lib/supabase/database.types";

type NotaRingkas = { id: number; kode: string; status: StatusNota; status_bayar: "belum" | "lunas"; total: number; dibuat_pada: string };

export default function DetailPelanggan() {
  const { id } = useParams<{ id: string }>();
  const { supabase, pengaturan } = useSesi();
  const [p, setP] = useState<Tables<"pelanggan"> | null>(null);
  const [nota, setNota] = useState<NotaRingkas[]>([]);
  const [galat, setGalat] = useState("");
  const [ubah, setUbah] = useState(false);
  const [toast, setToast] = useState<{ jenis: "ok" | "galat"; teks: string } | null>(null);

  const muat = useCallback(async () => {
    const [a, b] = await Promise.all([
      supabase.from("pelanggan").select("*").eq("id", Number(id)).maybeSingle(),
      supabase.from("nota").select("id,kode,status,status_bayar,total,dibuat_pada").eq("pelanggan_id", Number(id)).order("dibuat_pada", { ascending: false }).limit(50),
    ]);
    if (a.error || b.error) return setGalat((a.error ?? b.error)!.message);
    if (!a.data) return setGalat("Pelanggan tidak ditemukan.");
    setP(a.data);
    setNota(b.data ?? []);
  }, [id, supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    muat();
  }, [muat]);

  if (galat) return (<><Kepala judul="Pelanggan" kembali="/admin/pelanggan" /><Galat teks={galat} ulang={muat} /></>);
  if (!p || !pengaturan) return (<><Kepala judul="Pelanggan" kembali="/admin/pelanggan" /><Memuat /></>);

  const target = pengaturan.target_stempel;
  const bisaTukar = p.stempel >= target;
  const belum = nota.filter((n) => n.status_bayar === "belum" && n.status !== "batal");
  const totalBelanja = nota.filter((n) => n.status !== "batal").reduce((s, n) => s + n.total, 0);

  async function tukar() {
    if (!p) return;
    if (!confirm(`Tukar ${target} stempel dengan hadiah "${pengaturan!.hadiah_stempel}"?`)) return;
    const { error } = await supabase.from("pelanggan").update({ stempel: p.stempel - target }).eq("id", p.id);
    if (error) return setToast({ jenis: "galat", teks: pesanError(error) });
    setToast({ jenis: "ok", teks: "Stempel ditukar. Berikan hadiahnya ke pelanggan." });
    muat();
  }

  return (
    <main className="pb-6">
      <Kepala judul={p.nama} kembali="/admin/pelanggan" aksi={<button className="btn-line min-h-11 px-3 text-sm" onClick={() => setUbah(!ubah)}>{ubah ? "Tutup" : "Ubah"}</button>} />
      <div className="grid gap-4 p-4">
        {ubah ? (
          <FormPelanggan
            p={p}
            selesai={(ok) => {
              setUbah(false);
              setToast(ok ? { jenis: "ok", teks: "Data pelanggan disimpan" } : null);
              muat();
            }}
          />
        ) : (
          <section className="card grid gap-3 p-4" aria-label="Kontak">
            <div className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{tampilWa(p.no_wa)}</p>
                {p.alamat && <p className="text-sm text-muted">{p.alamat}</p>}
                {p.catatan && <p className="mt-1 text-sm">Catatan: {p.catatan}</p>}
              </div>
              <a href={linkWa(p.no_wa)} target="_blank" rel="noopener" className="btn-primary px-3" aria-label={`Chat WhatsApp ${p.nama}`}>
                <IkonWa className="size-5" /> Chat
              </a>
            </div>
            <dl className="grid grid-cols-2 gap-2 text-center">
              <div className="rounded-lg bg-surface-2 p-2">
                <dt className="text-xs text-muted">Jumlah nota</dt>
                <dd className="text-lg font-bold tabular-nums">{nota.filter((n) => n.status !== "batal").length}</dd>
              </div>
              <div className="rounded-lg bg-surface-2 p-2">
                <dt className="text-xs text-muted">Total belanja</dt>
                <dd className="text-lg font-bold tabular-nums">{rupiah(totalBelanja)}</dd>
              </div>
            </dl>
          </section>
        )}

        <section className="card p-4" aria-labelledby="h-stempel">
          <div className="flex items-baseline justify-between">
            <h2 id="h-stempel" className="font-bold">
              Kartu stempel
            </h2>
            <span className="font-bold tabular-nums">
              {p.stempel}/{target}
            </span>
          </div>
          <ol className="mt-3 grid grid-cols-5 gap-2" aria-label={`${p.stempel} dari ${target} stempel`}>
            {Array.from({ length: target }, (_, i) => (
              <li key={i} className={`grid aspect-square place-items-center rounded-full border-2 text-sm font-bold ${i < p.stempel ? "border-brand bg-brand text-on-brand" : "border-dashed border-line text-muted"}`}>
                {i + 1}
              </li>
            ))}
          </ol>
          <p className="mt-3 text-sm text-muted">Hadiah: {pengaturan.hadiah_stempel}. Stempel bertambah otomatis setiap cucian diambil.</p>
          {bisaTukar && (
            <button className="btn-primary mt-3 w-full" onClick={tukar}>
              Tukar {target} stempel
            </button>
          )}
        </section>

        {belum.length > 0 && (
          <p className="rounded-lg bg-accent-soft p-3 text-sm font-semibold text-on-accent">
            {belum.length} nota belum dibayar, total {rupiah(belum.reduce((s, n) => s + n.total, 0))}
          </p>
        )}

        <section className="card" aria-labelledby="h-riwayat">
          <h2 id="h-riwayat" className="border-b border-line p-4 font-bold">
            Riwayat nota
          </h2>
          {nota.length === 0 ? (
            <p className="p-4 text-sm text-muted">Belum ada nota untuk pelanggan ini.</p>
          ) : (
            <ul className="divide-y divide-line">
              {nota.map((n) => (
                <li key={n.id}>
                  <Link href={`/admin/nota/${n.id}`} className="flex min-h-14 items-center gap-3 px-4 py-2 hover:bg-surface-2">
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{n.kode}</span>
                      <span className="text-sm text-muted">{tanggal(n.dibuat_pada)}</span>
                    </span>
                    <span className="grid justify-items-end gap-1">
                      <span className="font-semibold tabular-nums">{rupiah(n.total)}</span>
                      <span className="flex gap-1">
                        <ChipStatus status={n.status} />
                        {n.status !== "batal" && n.status_bayar === "belum" && <ChipBayar lunas={false} />}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        <Link href="/admin/nota/baru" className="btn-line">
          Buat nota baru
        </Link>
      </div>
      <Toast pesan={toast} tutup={() => setToast(null)} />
    </main>
  );
}

function FormPelanggan({ p, selesai }: { p: Tables<"pelanggan">; selesai: (ok: boolean) => void }) {
  const { supabase } = useSesi();
  const [nama, setNama] = useState(p.nama);
  const [wa, setWa] = useState(tampilWa(p.no_wa));
  const [alamat, setAlamat] = useState(p.alamat);
  const [catatan, setCatatan] = useState(p.catatan);
  const [galat, setGalat] = useState("");
  const [proses, setProses] = useState(false);

  async function simpan(e: React.FormEvent) {
    e.preventDefault();
    if (nama.trim().length < 2) return setGalat("Isi nama pelanggan.");
    if (!waValid(wa)) return setGalat("Nomor WA tidak valid.");
    setProses(true);
    const { error } = await supabase
      .from("pelanggan")
      .update({ nama: nama.trim(), no_wa: normalWa(wa), alamat: alamat.trim(), catatan: catatan.trim() })
      .eq("id", p.id);
    setProses(false);
    if (error) return setGalat(pesanError(error));
    selesai(true);
  }

  return (
    <form onSubmit={simpan} className="card grid gap-3 p-4">
      <div>
        <label htmlFor="f-nama" className="label">Nama</label>
        <input id="f-nama" className="field" value={nama} onChange={(e) => setNama(e.target.value)} />
      </div>
      <div>
        <label htmlFor="f-wa" className="label">Nomor WhatsApp</label>
        <input id="f-wa" inputMode="tel" className="field" value={wa} onChange={(e) => setWa(e.target.value)} />
      </div>
      <div>
        <label htmlFor="f-alamat" className="label">Alamat</label>
        <input id="f-alamat" className="field" value={alamat} onChange={(e) => setAlamat(e.target.value)} placeholder="Boleh kosong" />
      </div>
      <div>
        <label htmlFor="f-catatan" className="label">Catatan</label>
        <textarea id="f-catatan" rows={2} className="field" value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder="Misal: alergi pewangi" />
      </div>
      {galat && <p role="alert" className="text-sm font-semibold text-danger">{galat}</p>}
      <button className="btn-primary" disabled={proses}>{proses ? "Menyimpan..." : "Simpan"}</button>
    </form>
  );
}
