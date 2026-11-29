"use client";

import { useCallback, useEffect, useState } from "react";
import { useSesi } from "@/components/sesi";
import { KhususPemilik } from "@/components/khusus-pemilik";
import { Galat, Kepala, Memuat, Saklar, Toast } from "@/components/ui";
import { LABEL_SATUAN, pesanError, rupiah } from "@/lib/format";
import { segarkanWebsite } from "@/app/actions";
import type { Enums, Tables } from "@/lib/supabase/database.types";

type Layanan = Tables<"layanan">;
const KATEGORI: Record<Enums<"kategori_layanan">, string> = { kiloan: "Kiloan", satuan: "Satuan", tambahan: "Tambahan" };

export default function Halaman() {
  return (
    <KhususPemilik judul="Layanan & harga">
      <DaftarLayanan />
    </KhususPemilik>
  );
}

function DaftarLayanan() {
  const { supabase } = useSesi();
  const [data, setData] = useState<Layanan[] | null>(null);
  const [galat, setGalat] = useState("");
  const [buka, setBuka] = useState<number | "baru" | null>(null);
  const [toast, setToast] = useState<{ jenis: "ok" | "galat"; teks: string } | null>(null);

  const muat = useCallback(async () => {
    const { data, error } = await supabase.from("layanan").select("*").order("urutan");
    if (error) return setGalat(error.message);
    setData(data);
  }, [supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    muat();
  }, [muat]);

  return (
    <main className="pb-6">
      <Kepala judul="Layanan & harga" kembali="/admin/lainnya" aksi={<button className="btn-primary min-h-11 px-3 text-sm" onClick={() => setBuka("baru")}>Tambah</button>} />
      {galat && <Galat teks={galat} ulang={muat} />}
      {!data && !galat && <Memuat />}
      {data && (
        <div className="grid gap-4 p-4">
          <p className="text-sm text-muted">Harga baru berlaku untuk nota berikutnya. Nota lama tetap memakai harga saat dibuat.</p>
          {buka === "baru" && (
            <FormLayanan
              urutan={(data.at(-1)?.urutan ?? 0) + 1}
              selesai={(teks) => {
                setBuka(null);
                if (teks) setToast({ jenis: "ok", teks });
                muat();
              }}
            />
          )}
          {(Object.keys(KATEGORI) as Enums<"kategori_layanan">[]).map((k) => {
            const isi = data.filter((l) => l.kategori === k);
            if (!isi.length) return null;
            return (
              <section key={k} aria-labelledby={`k-${k}`} className="card">
                <h2 id={`k-${k}`} className="border-b border-line px-4 py-3 font-bold">
                  {KATEGORI[k]}
                </h2>
                <ul className="divide-y divide-line">
                  {isi.map((l) => (
                    <li key={l.id}>
                      {buka === l.id ? (
                        <div className="p-3">
                          <FormLayanan
                            layanan={l}
                            selesai={(teks) => {
                              setBuka(null);
                              if (teks) setToast({ jenis: "ok", teks });
                              muat();
                            }}
                          />
                        </div>
                      ) : (
                        <button onClick={() => setBuka(l.id)} className="flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left hover:bg-surface-2">
                          <span className="min-w-0 flex-1">
                            <span className={`block font-semibold ${l.aktif ? "" : "text-muted line-through"}`}>{l.nama}</span>
                            <span className="text-sm text-muted">
                              {l.lama_hari} hari{!l.aktif && " · disembunyikan"}
                            </span>
                          </span>
                          <span className="font-bold tabular-nums">
                            {rupiah(l.harga)}/{LABEL_SATUAN[l.satuan]}
                          </span>
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
      <Toast pesan={toast} tutup={() => setToast(null)} />
    </main>
  );
}

function FormLayanan({ layanan, urutan, selesai }: { layanan?: Layanan; urutan?: number; selesai: (pesan?: string) => void }) {
  const { supabase } = useSesi();
  const [nama, setNama] = useState(layanan?.nama ?? "");
  const [deskripsi, setDeskripsi] = useState(layanan?.deskripsi ?? "");
  const [kategori, setKategori] = useState<Enums<"kategori_layanan">>(layanan?.kategori ?? "kiloan");
  const [satuan, setSatuan] = useState<Enums<"satuan_layanan">>(layanan?.satuan ?? "kg");
  const [harga, setHarga] = useState(String(layanan?.harga ?? ""));
  const [lama, setLama] = useState(String(layanan?.lama_hari ?? 2));
  const [aktif, setAktif] = useState(layanan?.aktif ?? true);
  const [galat, setGalat] = useState("");
  const [proses, setProses] = useState(false);

  async function simpan(e: React.FormEvent) {
    e.preventDefault();
    if (nama.trim().length < 2) return setGalat("Isi nama layanan.");
    if (!Number(harga)) return setGalat("Isi harga.");
    setProses(true);
    const isi = { nama: nama.trim(), deskripsi: deskripsi.trim(), kategori, satuan, harga: Number(harga), lama_hari: Number(lama) || 0, aktif };
    const { error } = layanan
      ? await supabase.from("layanan").update(isi).eq("id", layanan.id)
      : await supabase.from("layanan").insert({ ...isi, urutan: urutan ?? 99 });
    setProses(false);
    if (error) return setGalat(pesanError(error));
    segarkanWebsite().catch(() => {});
    selesai(layanan ? "Layanan disimpan" : "Layanan ditambahkan");
  }

  const id = layanan?.id ?? "baru";
  return (
    <form onSubmit={simpan} className="card grid gap-3 border-brand p-4">
      <p className="font-bold">{layanan ? `Ubah ${layanan.nama}` : "Layanan baru"}</p>
      <div>
        <label htmlFor={`n-${id}`} className="label">Nama layanan</label>
        <input id={`n-${id}`} className="field" value={nama} onChange={(e) => setNama(e.target.value)} placeholder="Misal Cuci Sepatu" />
      </div>
      <div>
        <label htmlFor={`d-${id}`} className="label">Keterangan</label>
        <input id={`d-${id}`} className="field" value={deskripsi} onChange={(e) => setDeskripsi(e.target.value)} placeholder="Tampil di website" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor={`k-${id}`} className="label">Kategori</label>
          <select id={`k-${id}`} className="field" value={kategori} onChange={(e) => setKategori(e.target.value as Enums<"kategori_layanan">)}>
            {Object.entries(KATEGORI).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor={`s-${id}`} className="label">Satuan</label>
          <select id={`s-${id}`} className="field" value={satuan} onChange={(e) => setSatuan(e.target.value as Enums<"satuan_layanan">)}>
            <option value="kg">per kg</option>
            <option value="pcs">per potong</option>
            <option value="m2">per m²</option>
          </select>
        </div>
        <div>
          <label htmlFor={`h-${id}`} className="label">Harga (Rp)</label>
          <input id={`h-${id}`} inputMode="numeric" className="field" value={harga} onChange={(e) => setHarga(e.target.value.replace(/\D/g, ""))} placeholder="7000" />
        </div>
        <div>
          <label htmlFor={`l-${id}`} className="label">Lama (hari)</label>
          <input id={`l-${id}`} inputMode="numeric" className="field" value={lama} onChange={(e) => setLama(e.target.value.replace(/\D/g, ""))} />
        </div>
      </div>
      <Saklar id={`a-${id}`} label="Tampilkan" keterangan="Matikan untuk menyembunyikan dari nota dan website" nyala={aktif} ubah={setAktif} />
      {galat && <p role="alert" className="text-sm font-semibold text-danger">{galat}</p>}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="btn-line" onClick={() => selesai()}>Batal</button>
        <button className="btn-primary" disabled={proses}>{proses ? "Menyimpan..." : "Simpan"}</button>
      </div>
    </form>
  );
}
