"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSesi } from "@/components/sesi";
import { Kepala } from "@/components/ui";

type Detektor = { detect(src: HTMLVideoElement): Promise<{ rawValue: string }[]> };
type DetektorKelas = new (o: { formats: string[] }) => Detektor;

export default function ScanNota() {
  const { supabase } = useSesi();
  const router = useRouter();
  const video = useRef<HTMLVideoElement>(null);
  const [pesan, setPesan] = useState("Arahkan kamera ke QR di nota pelanggan.");
  const [didukung, setDidukung] = useState(true);
  const [kode, setKode] = useState("");
  const [galat, setGalat] = useState("");

  async function buka(teks: string) {
    const token = teks.match(/\/n\/([0-9a-f]{10})/i)?.[1];
    const kodeNota = teks.match(/MCL-?\d+/i)?.[0];
    let kueri = supabase.from("nota").select("id");
    if (token) kueri = kueri.eq("token", token);
    else if (kodeNota) kueri = kueri.ilike("kode", kodeNota.toUpperCase().replace(/^MCL-?/, "MCL-"));
    else {
      setGalat("QR ini bukan nota Mecca Laundry.");
      return false;
    }
    const { data } = await kueri.maybeSingle();
    if (!data) {
      setGalat("Nota tidak ditemukan.");
      return false;
    }
    router.replace(`/admin/nota/${data.id}`);
    return true;
  }

  useEffect(() => {
    const Kelas = (window as unknown as { BarcodeDetector?: DetektorKelas }).BarcodeDetector;
    if (!Kelas || !navigator.mediaDevices?.getUserMedia) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDidukung(false);
      return;
    }
    let aliran: MediaStream | null = null;
    let jalan = true;
    const detektor = new Kelas({ formats: ["qr_code"] });
    (async () => {
      try {
        aliran = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        if (!video.current) return;
        video.current.srcObject = aliran;
        await video.current.play();
        while (jalan) {
          const hasil = await detektor.detect(video.current).catch(() => []);
          if (hasil[0]) {
            setPesan("QR terbaca, membuka nota...");
            if (await buka(hasil[0].rawValue)) return;
          }
          await new Promise((r) => setTimeout(r, 300));
        }
      } catch {
        setPesan("Kamera tidak bisa dibuka. Izinkan akses kamera, atau ketik nomor nota di bawah.");
      }
    })();
    return () => {
      jalan = false;
      aliran?.getTracks().forEach((t) => t.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main>
      <Kepala judul="Scan nota" kembali="/admin/nota" />
      <div className="grid gap-4 p-4">
        {didukung ? (
          <>
            <video ref={video} muted playsInline width={640} height={480} className="aspect-[4/3] w-full rounded-xl bg-ink object-cover" aria-label="Tampilan kamera" />
            <p className="text-center text-sm text-muted" role="status">
              {pesan}
            </p>
          </>
        ) : (
          <p className="rounded-lg bg-surface-2 p-3 text-sm">Browser ini belum bisa membaca QR. Ketik nomor nota di bawah.</p>
        )}
        <form
          className="card grid gap-3 p-4"
          onSubmit={(e) => {
            e.preventDefault();
            setGalat("");
            buka(/^\d+$/.test(kode.trim()) ? `MCL-${kode.trim().padStart(4, "0")}` : kode);
          }}
        >
          <label htmlFor="kode" className="label">
            Nomor nota
          </label>
          <input id="kode" className="field" value={kode} onChange={(e) => setKode(e.target.value)} placeholder="MCL-0001 atau 1" />
          {galat && (
            <p role="alert" className="text-sm font-semibold text-danger">
              {galat}
            </p>
          )}
          <button className="btn-primary">Buka nota</button>
        </form>
      </div>
    </main>
  );
}
