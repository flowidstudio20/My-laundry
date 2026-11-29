"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSesi } from "@/components/sesi";
import { Galat, Kepala, Memuat, Saklar } from "@/components/ui";
import { IkonLayanan } from "@/components/publik/ikon-laundry";
import { LABEL_METODE, LABEL_SATUAN, normalWa, pesanError, rupiah, tampilWa, waValid } from "@/lib/format";
import type { Enums, Tables } from "@/lib/supabase/database.types";

type Layanan = Tables<"layanan">;
type Pelanggan = Tables<"pelanggan">;

export default function Halaman() {
  return (
    <Suspense fallback={<Memuat />}>
      <NotaBaru />
    </Suspense>
  );
}

function lokalInput(d: Date) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

function NotaBaru() {
  const { supabase, pemilik, pengaturan } = useSesi();
  const router = useRouter();
  const cari = useSearchParams();
  const pesananId = cari.get("pesanan");

  const [layanan, setLayanan] = useState<Layanan[] | null>(null);
  const [galatMuat, setGalatMuat] = useState("");
  const [pelanggan, setPelanggan] = useState<Pelanggan | null>(null);
  const [jumlah, setJumlah] = useState<Record<number, string>>({});
  const [express, setExpress] = useState(false);
  const [antar, setAntar] = useState(false);
  const [rak, setRak] = useState("");
  const [potong, setPotong] = useState("");
  const [rincian, setRincian] = useState("");
  const [catatan, setCatatan] = useState("");
  const [estimasi, setEstimasi] = useState("");
  const [estimasiDiubah, setEstimasiDiubah] = useState(false);
  const [lunas, setLunas] = useState(false);
  const [metode, setMetode] = useState<Enums<"metode_bayar">>("tunai");
  const [diskon, setDiskon] = useState("");
  const [tukarStempel, setTukarStempel] = useState(false);
  const [proses, setProses] = useState(false);
  const [galat, setGalat] = useState("");
  const [awalPesanan, setAwalPesanan] = useState<Tables<"pesanan"> | null>(null);

  useEffect(() => {
    supabase
      .from("layanan")
      .select("*")
      .eq("aktif", true)
      .order("urutan")
      .then(({ data, error }) => {
        if (error) setGalatMuat(error.message);
        else setLayanan(data);
      });
  }, [supabase]);

  // Pesanan antar-jemput dari website: isi data pelanggan otomatis.
  useEffect(() => {
    if (!pesananId) return;
    (async () => {
      const { data: ps } = await supabase.from("pesanan").select("*").eq("id", Number(pesananId)).maybeSingle();
      if (!ps) return;
      setAwalPesanan(ps);
      setAntar(true);
      setCatatan([ps.layanan, ps.catatan].filter(Boolean).join(". "));
      const { data: pl } = await supabase.from("pelanggan").select("*").eq("no_wa", ps.no_wa).maybeSingle();
      if (pl) setPelanggan(pl);
    })();
  }, [pesananId, supabase]);

  const awalPelanggan = useMemo(
    () => (awalPesanan ? { nama: awalPesanan.nama, wa: awalPesanan.no_wa, alamat: awalPesanan.alamat } : undefined),
    [awalPesanan],
  );

  const dipilih = useMemo(
    () =>
      (layanan ?? [])
        .map((l) => ({ l, j: Number((jumlah[l.id] ?? "").replace(",", ".")) }))
        .filter((x) => x.j > 0),
    [layanan, jumlah],
  );
  const subtotal = dipilih.reduce((s, x) => s + Math.round(x.l.harga * x.j), 0);
  const nilaiDiskon = pemilik ? Math.min(Number(diskon) || 0, subtotal) : 0;
  const bisaTukar = !!pelanggan && !!pengaturan && pelanggan.stempel >= pengaturan.target_stempel;
  const potonganStempel = tukarStempel && bisaTukar ? (pengaturan?.nilai_hadiah ?? 0) : 0;
  const total = Math.max(subtotal - nilaiDiskon - potonganStempel, 0);

  // Perkiraan selesai otomatis dari layanan terlama, atau 1 hari jika express.
  useEffect(() => {
    if (estimasiDiubah) return;
    const hari = express ? 1 : Math.max(0, ...dipilih.map((x) => x.l.lama_hari));
    if (hari === 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setEstimasi("");
      return;
    }
    setEstimasi(lokalInput(new Date(Date.now() + hari * 86400000)));
  }, [dipilih, express, estimasiDiubah]);

  async function simpan() {
    setGalat("");
    if (!pelanggan) return setGalat("Pilih atau tambahkan pelanggan dulu.");
    if (dipilih.length === 0) return setGalat("Isi berat atau jumlah minimal satu layanan.");
    setProses(true);
    const { data, error } = await supabase.rpc("buat_nota", {
      p_nota: {
        pelanggan_id: pelanggan.id,
        express,
        antar,
        rak: rak.trim(),
        catatan: catatan.trim(),
        rincian_item: rincian.trim(),
        jumlah_item: potong ? Number(potong) : null,
        estimasi_selesai: estimasi ? new Date(estimasi).toISOString() : null,
        status_bayar: lunas ? "lunas" : "belum",
        metode_bayar: lunas ? metode : null,
        diskon: nilaiDiskon,
        tukar_stempel: potonganStempel > 0,
        pesanan_id: awalPesanan?.id ?? null,
      },
      p_item: dipilih.map((x) => ({
        layanan_id: x.l.id,
        nama_layanan: x.l.nama,
        satuan: x.l.satuan,
        harga: x.l.harga,
        jumlah: x.j,
      })),
    });
    setProses(false);
    if (error) return setGalat(pesanError(error));
    router.replace(`/admin/nota/${data}?baru=1`);
  }

  if (galatMuat) return <Galat teks={galatMuat} ulang={() => location.reload()} />;

  return (
    <main className="pb-28">
      <Kepala judul="Nota baru" kembali="/admin" />

      <div className="grid gap-4 p-4">
        {awalPesanan && (
          <p className="rounded-lg bg-accent-soft p-3 text-sm text-on-accent">
            Dari pesanan antar-jemput <b>{awalPesanan.nama}</b>, {awalPesanan.alamat}
          </p>
        )}

        <section aria-labelledby="h-pelanggan" className="card p-4">
          <h2 id="h-pelanggan" className="mb-3 font-bold">
            1. Pelanggan
          </h2>
          {pelanggan ? (
            <div className="flex items-center gap-3 rounded-lg bg-surface-2 p-3">
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{pelanggan.nama}</p>
                <p className="text-sm text-muted">
                  {tampilWa(pelanggan.no_wa)} · stempel {pelanggan.stempel}/{pengaturan?.target_stempel}
                </p>
              </div>
              <button className="btn-line min-h-11 px-3 text-sm" onClick={() => setPelanggan(null)}>
                Ganti
              </button>
            </div>
          ) : (
            <PilihPelanggan
              pilih={setPelanggan}
              awal={awalPelanggan}
            />
          )}
        </section>

        <section aria-labelledby="h-layanan" className="card p-4">
          <h2 id="h-layanan" className="mb-1 font-bold">
            2. Layanan
          </h2>
          <p className="mb-3 text-sm text-muted">Isi berat (kg) atau jumlah potong. Koma boleh, misal 3,5.</p>
          {!layanan ? (
            <Memuat teks="Memuat daftar harga..." />
          ) : layanan.length === 0 ? (
            <p className="text-sm text-muted">Belum ada layanan aktif. Pemilik bisa menambahkannya di Lainnya, Layanan & harga.</p>
          ) : (
            <ul className="grid gap-2">
              {layanan.map((l) => {
                const nilai = jumlah[l.id] ?? "";
                const kg = l.satuan !== "pcs";
                const j = Number(nilai.replace(",", ".")) || 0;
                return (
                  <li key={l.id} className={`flex items-center gap-3 rounded-lg border p-2 ${j > 0 ? "border-brand bg-brand-soft" : "border-line"}`}>
                    <span className={`grid size-10 shrink-0 place-items-center rounded-lg ${j > 0 ? "bg-brand text-on-brand" : "bg-brand-soft text-brand"}`}>
                      <IkonLayanan nama={l.nama} className="size-5" />
                    </span>
                    <label htmlFor={`l-${l.id}`} className="min-w-0 flex-1">
                      <span className="block font-semibold leading-tight">{l.nama}</span>
                      <span className="text-sm text-muted">
                        {rupiah(l.harga)}/{LABEL_SATUAN[l.satuan]}
                        {j > 0 && <b className="text-ink"> = {rupiah(Math.round(l.harga * j))}</b>}
                      </span>
                    </label>
                    {kg ? (
                      <div className="flex items-center gap-1">
                        <input
                          id={`l-${l.id}`}
                          inputMode="decimal"
                          className="field w-20 text-right tabular-nums"
                          placeholder="0"
                          value={nilai}
                          onChange={(e) => setJumlah({ ...jumlah, [l.id]: e.target.value.replace(/[^0-9.,]/g, "") })}
                        />
                        <span className="w-6 text-sm text-muted">{LABEL_SATUAN[l.satuan]}</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1">
                        <button type="button" aria-label={`Kurangi ${l.nama}`} className="btn-line size-11 px-0 text-xl" onClick={() => setJumlah({ ...jumlah, [l.id]: String(Math.max(0, j - 1) || "") })}>
                          −
                        </button>
                        <input id={`l-${l.id}`} inputMode="numeric" className="field w-12 px-1 text-center tabular-nums" placeholder="0" value={nilai} onChange={(e) => setJumlah({ ...jumlah, [l.id]: e.target.value.replace(/\D/g, "") })} />
                        <button type="button" aria-label={`Tambah ${l.nama}`} className="btn-line size-11 px-0 text-xl" onClick={() => setJumlah({ ...jumlah, [l.id]: String(j + 1) })}>
                          +
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section aria-labelledby="h-detail" className="card grid gap-4 p-4">
          <h2 id="h-detail" className="font-bold">
            3. Detail cucian
          </h2>
          <Saklar id="express" label="Express" keterangan="Perkiraan selesai jadi 1 hari. Biaya tambahannya pilih di daftar layanan." nyala={express} ubah={setExpress} />
          <Saklar id="antar" label="Diantar ke rumah" nyala={antar} ubah={setAntar} />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="rak" className="label">
                Rak / kantong
              </label>
              <input id="rak" className="field" value={rak} onChange={(e) => setRak(e.target.value)} placeholder="Misal A3" />
            </div>
            <div>
              <label htmlFor="potong" className="label">
                Jumlah potong
              </label>
              <input id="potong" inputMode="numeric" className="field" value={potong} onChange={(e) => setPotong(e.target.value.replace(/\D/g, ""))} placeholder="Boleh kosong" />
            </div>
          </div>
          <div>
            <label htmlFor="rincian" className="label">
              Rincian pakaian
            </label>
            <input id="rincian" className="field" value={rincian} onChange={(e) => setRincian(e.target.value)} placeholder="Misal 5 kaos, 3 celana, 1 jaket" />
          </div>
          <div>
            <label htmlFor="estimasi" className="label">
              Perkiraan selesai
            </label>
            <input
              id="estimasi"
              type="datetime-local"
              className="field"
              value={estimasi}
              onChange={(e) => {
                setEstimasi(e.target.value);
                setEstimasiDiubah(true);
              }}
            />
          </div>
          <div>
            <label htmlFor="catatan" className="label">
              Catatan
            </label>
            <textarea id="catatan" rows={2} className="field" value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder="Misal: noda di kerah, jangan pakai pewangi" />
          </div>
        </section>

        <section aria-labelledby="h-bayar" className="card grid gap-4 p-4">
          <h2 id="h-bayar" className="font-bold">
            4. Pembayaran
          </h2>
          <Saklar id="lunas" label="Sudah dibayar sekarang" nyala={lunas} ubah={setLunas} />
          {lunas && (
            <fieldset>
              <legend className="label">Cara bayar</legend>
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(LABEL_METODE) as Enums<"metode_bayar">[]).map((m) => (
                  <button key={m} type="button" aria-pressed={metode === m} onClick={() => setMetode(m)} className={metode === m ? "btn-primary" : "btn-line"}>
                    {LABEL_METODE[m]}
                  </button>
                ))}
              </div>
            </fieldset>
          )}
          {bisaTukar && (
            <div className="rounded-lg border-2 border-brand bg-brand-soft p-3">
              <Saklar
                id="tukar"
                label={`Tukar stempel: potong ${rupiah(pengaturan?.nilai_hadiah ?? 0)}`}
                keterangan={`Stempel ${pelanggan?.stempel}/${pengaturan?.target_stempel} sudah penuh. Kalau dipakai, stempel berkurang ${pengaturan?.target_stempel}.`}
                nyala={tukarStempel}
                ubah={setTukarStempel}
              />
            </div>
          )}
          {pemilik && (
            <div>
              <label htmlFor="diskon" className="label">
                Diskon (Rp)
              </label>
              <input id="diskon" inputMode="numeric" className="field" value={diskon} onChange={(e) => setDiskon(e.target.value.replace(/\D/g, ""))} placeholder="0" />
            </div>
          )}
        </section>

        {galat && (
          <p role="alert" className="rounded-lg bg-danger-soft p-3 text-sm font-semibold text-danger">
            {galat}
          </p>
        )}
      </div>

      <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-10 border-t border-line bg-surface">
        <div className="mx-auto flex max-w-xl items-center gap-3 px-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted">{nilaiDiskon + potonganStempel > 0 ? `Potongan ${rupiah(nilaiDiskon + potonganStempel)}` : "Total"}</p>
            <p className="text-xl font-extrabold tabular-nums">{rupiah(total)}</p>
          </div>
          <button className="btn-primary min-h-12 px-6" onClick={simpan} disabled={proses}>
            {proses ? "Menyimpan..." : "Simpan nota"}
          </button>
        </div>
      </div>
    </main>
  );
}

function PilihPelanggan({
  pilih,
  awal,
}: {
  pilih: (p: Pelanggan) => void;
  awal?: { nama: string; wa: string; alamat: string };
}) {
  const { supabase } = useSesi();
  const [q, setQ] = useState("");
  const [hasil, setHasil] = useState<Pelanggan[]>([]);
  const [mencari, setMencari] = useState(false);
  const [baru, setBaru] = useState(false);
  const [nama, setNama] = useState("");
  const [wa, setWa] = useState("");
  const [alamat, setAlamat] = useState("");
  const [galat, setGalat] = useState("");
  const [proses, setProses] = useState(false);

  useEffect(() => {
    if (!awal) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setBaru(true);
    setNama(awal.nama);
    setWa(awal.wa);
    setAlamat(awal.alamat);
  }, [awal]);

  useEffect(() => {
    const kata = q.trim();
    if (kata.length < 2) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setHasil([]);
      return;
    }
    setMencari(true);
    const t = setTimeout(async () => {
      const angka = kata.replace(/\D/g, "");
      const filter = angka.length >= 3 ? `no_wa.ilike.%${normalWa(angka).slice(-10)}%` : `nama.ilike.%${kata.replace(/[%,()]/g, "")}%`;
      const { data } = await supabase.from("pelanggan").select("*").or(filter).order("nama").limit(8);
      setHasil(data ?? []);
      setMencari(false);
    }, 300);
    return () => clearTimeout(t);
  }, [q, supabase]);

  async function tambah() {
    setGalat("");
    if (nama.trim().length < 2) return setGalat("Isi nama pelanggan.");
    if (!waValid(wa)) return setGalat("Nomor WA tidak valid. Contoh: 0812 3456 7890.");
    setProses(true);
    const nomor = normalWa(wa);
    const ada = await supabase.from("pelanggan").select("*").eq("no_wa", nomor).maybeSingle();
    if (ada.data) {
      setProses(false);
      return pilih(ada.data);
    }
    const { data, error } = await supabase
      .from("pelanggan")
      .insert({ nama: nama.trim(), no_wa: nomor, alamat: alamat.trim() })
      .select()
      .single();
    setProses(false);
    if (error) return setGalat(pesanError(error));
    pilih(data);
  }

  if (baru) {
    return (
      <div className="grid gap-3">
        <div>
          <label htmlFor="p-nama" className="label">
            Nama pelanggan
          </label>
          <input id="p-nama" className="field" value={nama} onChange={(e) => setNama(e.target.value)} placeholder="Nama pelanggan" autoComplete="off" />
        </div>
        <div>
          <label htmlFor="p-wa" className="label">
            Nomor WhatsApp
          </label>
          <input id="p-wa" inputMode="tel" className="field" value={wa} onChange={(e) => setWa(e.target.value)} placeholder="08xx xxxx xxxx" autoComplete="off" />
        </div>
        <div>
          <label htmlFor="p-alamat" className="label">
            Alamat (untuk antar)
          </label>
          <input id="p-alamat" className="field" value={alamat} onChange={(e) => setAlamat(e.target.value)} placeholder="Boleh kosong" />
        </div>
        {galat && (
          <p role="alert" className="text-sm font-semibold text-danger">
            {galat}
          </p>
        )}
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className="btn-line" onClick={() => setBaru(false)}>
            Cari saja
          </button>
          <button type="button" className="btn-primary" onClick={tambah} disabled={proses}>
            {proses ? "Menyimpan..." : "Pakai pelanggan ini"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-3">
      <label htmlFor="cari-pelanggan" className="sr-only">
        Cari nama atau nomor WA
      </label>
      <input id="cari-pelanggan" className="field" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari nama atau nomor WA" autoComplete="off" type="search" />
      {mencari && <p className="text-sm text-muted" role="status">Mencari...</p>}
      {!mencari && q.trim().length >= 2 && hasil.length === 0 && <p className="text-sm text-muted">Tidak ditemukan. Tambahkan sebagai pelanggan baru.</p>}
      {hasil.length > 0 && (
        <ul className="divide-y divide-line rounded-lg border border-line">
          {hasil.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => pilih(p)} className="flex min-h-12 w-full items-center justify-between gap-2 px-3 py-2 text-left hover:bg-surface-2">
                <span className="truncate font-semibold">{p.nama}</span>
                <span className="shrink-0 text-sm text-muted">{tampilWa(p.no_wa)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        className="btn-soft"
        onClick={() => {
          setBaru(true);
          if (/\d{4,}/.test(q)) setWa(q);
          else setNama(q);
        }}
      >
        Pelanggan baru
      </button>
    </div>
  );
}
