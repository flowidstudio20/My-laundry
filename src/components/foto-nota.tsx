"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSesi } from "./sesi";
import { pesanError } from "@/lib/format";

/** Mengecilkan foto kamera (bisa 5 MB lebih) jadi JPEG sekitar 1280 px. */
async function kecilkan(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const skala = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * skala);
  canvas.height = Math.round(bitmap.height * skala);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((ok, gagal) =>
    canvas.toBlob((b) => (b ? ok(b) : gagal(new Error("Gagal memproses foto"))), "image/jpeg", 0.8),
  );
}

export function FotoNota({ notaId }: { notaId: number }) {
  const { supabase } = useSesi();
  const [foto, setFoto] = useState<{ id: number; url: string }[] | null>(null);
  const [galat, setGalat] = useState("");
  const [unggah, setUnggah] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const muat = useCallback(async () => {
    const { data, error } = await supabase.from("foto_nota").select("*").eq("nota_id", notaId).order("id");
    if (error) return setGalat(error.message);
    if (!data.length) return setFoto([]);
    const { data: url } = await supabase.storage.from("foto-nota").createSignedUrls(
      data.map((f) => f.path),
      3600,
    );
    setFoto(data.map((f, i) => ({ id: f.id, url: url?.[i]?.signedUrl ?? "" })));
  }, [notaId, supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    muat();
  }, [muat]);

  async function pilih(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setGalat("");
    setUnggah(true);
    try {
      const blob = await kecilkan(file);
      const path = `${notaId}/${Date.now()}.jpg`;
      const up = await supabase.storage.from("foto-nota").upload(path, blob, { contentType: "image/jpeg" });
      if (up.error) throw up.error;
      const ins = await supabase.from("foto_nota").insert({ nota_id: notaId, path });
      if (ins.error) throw ins.error;
      await muat();
    } catch (err) {
      setGalat(pesanError(err));
    } finally {
      setUnggah(false);
    }
  }

  return (
    <section className="card p-4" aria-labelledby="h-foto">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 id="h-foto" className="font-bold">
          Foto bukti
        </h2>
        <button className="btn-soft min-h-11 px-3 text-sm" onClick={() => input.current?.click()} disabled={unggah}>
          {unggah ? "Mengunggah..." : "Ambil foto"}
        </button>
        <input ref={input} type="file" accept="image/*" capture="environment" className="hidden" onChange={pilih} aria-label="Pilih foto bukti" />
      </div>
      {galat && (
        <p role="alert" className="mb-2 text-sm font-semibold text-danger">
          {galat}
        </p>
      )}
      {foto === null ? (
        <p className="text-sm text-muted" role="status">Memuat foto...</p>
      ) : foto.length === 0 ? (
        <p className="text-sm text-muted">Belum ada foto. Foto kondisi cucian saat diterima, misal noda atau kancing lepas, untuk bukti kalau ada komplain.</p>
      ) : (
        <ul className="grid grid-cols-3 gap-2">
          {foto.map((f) => (
            <li key={f.id}>
              <a href={f.url} target="_blank" rel="noopener" className="block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={f.url} alt="Foto bukti cucian" width={200} height={200} loading="lazy" className="aspect-square w-full rounded-lg object-cover" />
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
