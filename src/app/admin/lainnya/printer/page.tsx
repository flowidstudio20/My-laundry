"use client";

import { useEffect, useState } from "react";
import { Kepala, Saklar } from "@/components/ui";
import {
  bluetoothTersedia,
  cetakBluetooth,
  cetakRawBT,
  hubungkanPrinter,
  infoPrinter,
  namaPrinter,
  opsiCetak,
  simpanOpsiCetak,
  strukTes,
  type Kecepatan,
  type OpsiCetak,
} from "@/lib/printer";

export default function Printer() {
  const [bt, setBt] = useState<boolean | null>(null);
  const [nama, setNama] = useState<string | null>(null);
  const [info, setInfo] = useState<ReturnType<typeof infoPrinter> | null>(null);
  const [opsi, setOpsi] = useState<OpsiCetak>({ qr: true, salinan: 1, kecepatan: "pelan" });
  const [pesan, setPesan] = useState<{ jenis: "ok" | "galat"; teks: string } | null>(null);
  const [sibuk, setSibuk] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setBt(bluetoothTersedia());
    setNama(namaPrinter());
    setOpsi(opsiCetak());
  }, []);

  function ubahOpsi(o: OpsiCetak) {
    setOpsi(o);
    simpanOpsiCetak(o);
  }

  async function jalankan(fn: () => Promise<unknown>, ok: string) {
    setSibuk(true);
    setPesan(null);
    try {
      await fn();
      setNama(namaPrinter());
      setInfo(infoPrinter());
      setPesan({ jenis: "ok", teks: ok });
    } catch (e) {
      const m = (e as Error).message;
      setPesan({ jenis: "galat", teks: /cancel|chooser/i.test(m) ? "Pemilihan printer dibatalkan." : m });
    } finally {
      setSibuk(false);
    }
  }

  return (
    <main className="pb-6">
      <Kepala judul="Printer" kembali="/admin/lainnya" />
      <div className="grid gap-4 p-4">
        <section className="card grid gap-3 p-4" aria-labelledby="h-bt">
          <h2 id="h-bt" className="font-bold">Bluetooth langsung</h2>
          {bt === false ? (
            <p className="text-sm text-muted">Browser ini tidak mendukung Bluetooth web. Buka aplikasi ini di Chrome Android, atau pakai RawBT di bawah.</p>
          ) : (
            <>
              <p className="text-sm text-muted">
                Nyalakan printer BP-ECO58D dan Bluetooth HP. Tekan Sambungkan, lalu pilih <b className="text-ink">RPP02N</b>. Setelah aplikasi ditutup, HP akan meminta pilih printer sekali lagi saat mencetak.
              </p>
              <p className="rounded-lg bg-surface-2 p-3 text-sm font-semibold" role="status">
                {nama ? `Tersambung: ${nama}` : "Belum tersambung"}
              </p>
              {info?.cara && (
                <dl className="grid gap-1 rounded-lg border border-line p-3 text-sm">
                  <div className="flex justify-between gap-2"><dt className="text-muted">Cara kirim di HP ini</dt><dd className="text-right font-semibold">{info.cara}</dd></div>
                  <div className="flex justify-between gap-2"><dt className="text-muted">Kecepatan</dt><dd className="font-semibold capitalize">{info.kecepatan}</dd></div>
                </dl>
              )}
              <div className="grid grid-cols-2 gap-2">
                <button className="btn-primary" disabled={sibuk} onClick={() => jalankan(hubungkanPrinter, "Printer tersambung")}>
                  Sambungkan
                </button>
                <button className="btn-line" disabled={sibuk} onClick={() => jalankan(() => cetakBluetooth(strukTes()), "Tes terkirim. Cek kertas di printer.")}>
                  Tes cetak
                </button>
              </div>
            </>
          )}
        </section>

        <section className="card grid gap-3 p-4" aria-labelledby="h-rawbt">
          <h2 id="h-rawbt" className="font-bold">Cadangan: aplikasi RawBT</h2>
          <p className="text-sm text-muted">
            Kalau Bluetooth langsung gagal, pasang aplikasi RawBT dari Play Store, sambungkan ke RPP02N di dalam RawBT, lalu tekan tombol di bawah. Bila Bluetooth langsung tidak tersedia, tombol cetak di nota otomatis memakai RawBT.
          </p>
          <button className="btn-line" onClick={() => cetakRawBT(strukTes())}>
            Tes cetak lewat RawBT
          </button>
        </section>

        <section className="card grid gap-3 p-4" aria-labelledby="h-opsi">
          <h2 id="h-opsi" className="font-bold">Isi struk</h2>
          <Saklar id="qr" label="Cetak QR status" keterangan="Matikan kalau QR tercetak sebagai huruf acak. Link status tetap dicetak sebagai teks." nyala={opsi.qr} ubah={(v) => ubahOpsi({ ...opsi, qr: v })} />
          <fieldset>
            <legend className="label">Jumlah salinan nota</legend>
            <div className="grid grid-cols-3 gap-2">
              {[1, 2, 3].map((n) => (
                <button key={n} type="button" aria-pressed={opsi.salinan === n} onClick={() => ubahOpsi({ ...opsi, salinan: n })} className={opsi.salinan === n ? "btn-primary" : "btn-line"}>
                  {n}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="label">Kecepatan kirim ke printer</legend>
            <div className="grid grid-cols-3 gap-2">
              {(["pelan", "sedang", "cepat"] as Kecepatan[]).map((k) => (
                <button key={k} type="button" aria-pressed={opsi.kecepatan === k} onClick={() => ubahOpsi({ ...opsi, kecepatan: k })} className={opsi.kecepatan === k ? "btn-primary" : "btn-line"}>
                  {k === "pelan" ? "Pelan" : k === "sedang" ? "Sedang" : "Cepat"}
                </button>
              ))}
            </div>
            <p className="mt-1 text-xs text-muted">Kalau struk berhenti di tengah atau Bluetooth putus, pakai Pelan. Coba Sedang kalau Pelan sudah lancar tapi terasa lambat.</p>
          </fieldset>
          <p className="text-xs text-muted">Disimpan di HP ini saja.</p>
        </section>

        {pesan && (
          <p role={pesan.jenis === "galat" ? "alert" : "status"} className={`rounded-lg p-3 text-sm font-semibold ${pesan.jenis === "galat" ? "bg-danger-soft text-danger" : "bg-ok-soft text-ok"}`}>
            {pesan.teks}
          </p>
        )}
      </div>
    </main>
  );
}
