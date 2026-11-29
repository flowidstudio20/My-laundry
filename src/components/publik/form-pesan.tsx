"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { IkonWa } from "@/components/ikon";
import { normalWa, waValid } from "@/lib/format";

export function FormPesan({ noWaToko, layanan }: { noWaToko: string; layanan: string[] }) {
  const [nama, setNama] = useState("");
  const [wa, setWa] = useState("");
  const [alamat, setAlamat] = useState("");
  const [titik, setTitik] = useState<{ lat: number; lng: number } | null>(null);
  const [cariTitik, setCariTitik] = useState(false);
  const [pesanTitik, setPesanTitik] = useState("");
  const [jadwal, setJadwal] = useState("");
  const [pilihan, setPilihan] = useState<string[]>([]);
  const [catatan, setCatatan] = useState("");
  const [galat, setGalat] = useState("");
  const [proses, setProses] = useState(false);
  const [terkirim, setTerkirim] = useState(false);

  function ambilLokasi() {
    if (!navigator.geolocation) return setPesanTitik("HP ini tidak bisa membagikan lokasi. Tulis patokan di alamat saja.");
    setCariTitik(true);
    setPesanTitik("");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setTitik({ lat: p.coords.latitude, lng: p.coords.longitude });
        setCariTitik(false);
      },
      () => {
        setCariTitik(false);
        setPesanTitik("Lokasi tidak bisa diambil. Izinkan akses lokasi, atau tulis patokan di alamat.");
      },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }

  async function kirim(e: React.FormEvent) {
    e.preventDefault();
    setGalat("");
    if (nama.trim().length < 2) return setGalat("Isi nama kamu.");
    if (!waValid(wa)) return setGalat("Nomor WhatsApp tidak valid. Contoh: 0812 3456 7890.");
    if (alamat.trim().length < 8) return setGalat("Tulis alamat lengkap dengan patokan, supaya kurir tidak nyasar.");
    setProses(true);
    const { error } = await createClient()
      .from("pesanan")
      .insert({
        nama: nama.trim(),
        no_wa: normalWa(wa),
        alamat: alamat.trim(),
        lat: titik?.lat ?? null,
        lng: titik?.lng ?? null,
        jadwal_jemput: jadwal ? new Date(jadwal).toISOString() : null,
        layanan: pilihan.join(", "),
        catatan: catatan.trim(),
      });
    setProses(false);
    if (error) return setGalat(/fetch/i.test(error.message) ? "Tidak ada koneksi internet. Coba lagi." : "Pesanan gagal dikirim. Coba lagi, atau pesan lewat WhatsApp.");
    setTerkirim(true);
  }

  if (terkirim) {
    const teks = `Halo Mecca Laundry, saya ${nama.trim()} baru isi form antar-jemput untuk alamat ${alamat.trim()}.`;
    return (
      <div className="card mt-6 grid gap-3 border-ok p-5" role="status">
        <h2 className="text-xl font-extrabold">Pesanan terkirim</h2>
        <p className="text-muted">Kami akan menghubungi nomor WhatsApp kamu sebelum menjemput. Kalau buru-buru, kabari kami langsung.</p>
        <a href={`https://wa.me/${noWaToko}?text=${encodeURIComponent(teks)}`} target="_blank" rel="noopener" className="btn-primary">
          <IkonWa className="size-5" /> Kabari lewat WhatsApp
        </a>
      </div>
    );
  }

  return (
    <form onSubmit={kirim} className="card mt-6 grid gap-4 p-5" noValidate>
      <div>
        <label htmlFor="nama" className="label">Nama</label>
        <input id="nama" className="field" value={nama} onChange={(e) => setNama(e.target.value)} placeholder="Nama kamu" autoComplete="name" />
      </div>
      <div>
        <label htmlFor="wa" className="label">Nomor WhatsApp</label>
        <input id="wa" inputMode="tel" className="field" value={wa} onChange={(e) => setWa(e.target.value)} placeholder="08xx xxxx xxxx" autoComplete="tel" />
      </div>
      <div>
        <label htmlFor="alamat" className="label">Alamat jemput</label>
        <textarea id="alamat" rows={3} className="field" value={alamat} onChange={(e) => setAlamat(e.target.value)} placeholder="Nama jalan, blok, nomor rumah, dan patokan" autoComplete="street-address" />
      </div>
      <div className="grid gap-2">
        <button type="button" className="btn-soft" onClick={ambilLokasi} disabled={cariTitik}>
          {cariTitik ? "Mengambil lokasi..." : titik ? "Lokasi tersimpan, ambil ulang" : "Bagikan titik lokasi saya"}
        </button>
        {titik && <p className="text-sm text-ok" role="status">Titik lokasi tersimpan. Kurir bisa langsung buka rutenya.</p>}
        {pesanTitik && <p className="text-sm text-danger" role="alert">{pesanTitik}</p>}
      </div>
      <div>
        <label htmlFor="jadwal" className="label">Jemput kapan?</label>
        <input id="jadwal" type="datetime-local" className="field" value={jadwal} onChange={(e) => setJadwal(e.target.value)} />
        <p className="mt-1 text-xs text-muted">Kosongkan kalau secepatnya.</p>
      </div>
      {layanan.length > 0 && (
        <fieldset>
          <legend className="label">Layanan yang dibutuhkan</legend>
          <div className="flex flex-wrap gap-2">
            {layanan.map((l) => {
              const aktif = pilihan.includes(l);
              return (
                <button
                  key={l}
                  type="button"
                  aria-pressed={aktif}
                  onClick={() => setPilihan(aktif ? pilihan.filter((x) => x !== l) : [...pilihan, l])}
                  className={`min-h-11 rounded-lg border px-3 text-sm font-semibold ${aktif ? "border-brand bg-brand text-on-brand" : "border-line bg-surface hover:bg-surface-2"}`}
                >
                  {l}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}
      <div>
        <label htmlFor="catatan" className="label">Catatan</label>
        <textarea id="catatan" rows={2} className="field" value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder="Misal: ada 2 bedcover, rumah pagar hijau" />
      </div>
      {galat && <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{galat}</p>}
      <button className="btn-primary min-h-12" disabled={proses}>{proses ? "Mengirim..." : "Kirim pesanan jemput"}</button>
    </form>
  );
}
