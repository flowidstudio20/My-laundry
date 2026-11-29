"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useSesi } from "@/components/sesi";
import { IkonWa } from "@/components/ikon";
import { ChipBayar, Galat, Kepala, Kosong, Memuat } from "@/components/ui";
import { ALUR_STATUS, LABEL_STATUS, hariLalu, pesanError, tanggal, type StatusNota } from "@/lib/format";
import { isiTemplate, linkWa, type Nota, type Pelanggan } from "@/lib/wa";

const TAHAP = ["diterima", "dicuci", "disetrika", "siap"] as const satisfies StatusNota[];
type Tahap = (typeof TAHAP)[number];
type Baris = Nota & { pelanggan: Pelanggan };

export default function Cucian() {
  const { supabase, pengaturan } = useSesi();
  const [tab, setTab] = useState<Tahap>("diterima");
  const [semua, setSemua] = useState<Baris[] | null>(null);
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState<number | null>(null);
  const [kabar, setKabar] = useState<{ kode: string; link: string } | null>(null);

  const muat = useCallback(async () => {
    const { data, error } = await supabase
      .from("nota")
      .select("*, pelanggan(*)")
      .in("status", TAHAP)
      .order("estimasi_selesai", { ascending: true, nullsFirst: false });
    if (error) return setGalat(error.message);
    setGalat("");
    setSemua(data as Baris[]);
  }, [supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    muat();
  }, [muat]);

  async function maju(n: Baris, ke: StatusNota) {
    setSibuk(n.id);
    setKabar(null);
    const { error } = await supabase.from("nota").update({ status: ke }).eq("id", n.id);
    if (error) {
      setSibuk(null);
      setGalat(pesanError(error));
      return;
    }
    if (ke === "siap" && pengaturan) {
      const { data: items } = await supabase.from("nota_item").select("*").eq("nota_id", n.id);
      const { pelanggan, ...nota } = n;
      const teks = isiTemplate(n.antar ? "siap_antar" : "siap", {
        nota: { ...nota, status: "siap" },
        items: items ?? [],
        pelanggan,
        pengaturan,
      });
      setKabar({ kode: n.kode, link: linkWa(pelanggan.no_wa, teks) });
    }
    await muat();
    setSibuk(null);
  }

  const daftar = (semua ?? []).filter((n) => n.status === tab);

  return (
    <main>
      <Kepala judul="Cucian" />
      <div role="tablist" aria-label="Tahap cucian" className="sticky top-14 z-10 grid grid-cols-4 border-b border-line bg-surface">
        {TAHAP.map((s) => {
          const jml = (semua ?? []).filter((n) => n.status === s).length;
          return (
            <button
              key={s}
              role="tab"
              aria-selected={tab === s}
              onClick={() => setTab(s)}
              className={`min-h-14 border-b-[3px] px-1 text-xs font-semibold ${tab === s ? "border-brand text-brand" : "border-transparent text-muted hover:text-ink"}`}
            >
              <span className="block text-lg font-extrabold tabular-nums">{semua ? jml : "-"}</span>
              {s === "siap" ? "Siap" : LABEL_STATUS[s]}
            </button>
          );
        })}
      </div>

      {kabar && (
        <div className="m-4 flex items-center gap-3 rounded-xl bg-accent-soft p-3 text-on-accent">
          <p className="flex-1 text-sm font-semibold">{kabar.kode} siap. Kabari pelanggan?</p>
          <a href={kabar.link} target="_blank" rel="noopener" onClick={() => setKabar(null)} className="btn-primary min-h-11 px-3 text-sm">
            <IkonWa className="size-5" /> Kirim WA
          </a>
        </div>
      )}

      {galat && <Galat teks={galat} ulang={muat} />}
      {!semua && !galat && <Memuat />}
      {semua && daftar.length === 0 && (
        <Kosong
          tahap={tab}
          judul={`Tidak ada cucian ${LABEL_STATUS[tab].toLowerCase()}`}
          teks={tab === "diterima" ? "Cucian dari nota baru masuk ke sini." : "Pindahkan cucian dari tahap sebelumnya."}
        />
      )}
      {daftar.length > 0 && (
        <ul className="grid gap-3 p-4">
          {daftar.map((n) => {
            const i = ALUR_STATUS.indexOf(n.status);
            const ke = ALUR_STATUS[i + 1];
            const telat = n.estimasi_selesai && new Date(n.estimasi_selesai) < new Date() && n.status !== "siap";
            const lama = n.status === "siap" ? hariLalu(n.diperbarui_pada) : 0;
            return (
              <li key={n.id} className="card p-3">
                <Link href={`/admin/nota/${n.id}`} className="flex items-start gap-3 rounded-lg hover:bg-surface-2">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold">{n.pelanggan.nama}</span>
                    <span className="block text-sm text-muted">
                      {n.kode}
                      {n.rak && <> · Rak {n.rak}</>}
                    </span>
                    <span className={`block text-sm ${telat ? "font-semibold text-danger" : "text-muted"}`}>
                      {n.status === "siap"
                        ? lama >= 3
                          ? `${lama} hari belum diambil`
                          : `Siap sejak ${tanggal(n.diperbarui_pada, { jam: true })}`
                        : n.estimasi_selesai
                          ? `${telat ? "Terlambat, janji " : "Janji "}${tanggal(n.estimasi_selesai, { jam: true })}`
                          : "Tanpa perkiraan selesai"}
                    </span>
                  </span>
                  <span className="grid justify-items-end gap-1">
                    {n.express && <span className="rounded-md bg-ink px-2 py-0.5 text-xs font-bold text-surface">Express</span>}
                    {n.antar && <span className="rounded-md bg-surface-2 px-2 py-0.5 text-xs font-bold">Diantar</span>}
                    <ChipBayar lunas={n.status_bayar === "lunas"} />
                  </span>
                </Link>
                {n.status !== "siap" ? (
                  <div className="mt-3 flex gap-2">
                    <button className="btn-soft flex-1" onClick={() => maju(n, ke)} disabled={sibuk === n.id}>
                      {sibuk === n.id ? "Menyimpan..." : `Pindah ke ${LABEL_STATUS[ke].toLowerCase()}`}
                    </button>
                    {n.status === "dicuci" && (
                      <button className="btn-line px-3 text-sm" onClick={() => maju(n, "siap")} disabled={sibuk === n.id}>
                        Langsung siap
                      </button>
                    )}
                  </div>
                ) : (
                  <Link href={`/admin/nota/${n.id}`} className="btn-soft mt-3 w-full">
                    Serahkan ke pelanggan
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
