"use client";

import { useEffect, useState } from "react";
import type { JamBuka } from "@/lib/publik";

const HARI = ["minggu", "senin", "selasa", "rabu", "kamis", "jumat", "sabtu"];

/** Hari dan menit sekarang di WIB, apa pun zona waktu HP pelanggan. */
function sekarangWib() {
  const bagian = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jakarta",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const ambil = (t: string) => bagian.find((b) => b.type === t)?.value ?? "";
  const hari = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(ambil("weekday"));
  return { hari, menit: Number(ambil("hour")) * 60 + Number(ambil("minute")) };
}

const keMenit = (j: string) => Number(j.slice(0, 2)) * 60 + Number(j.slice(3, 5));

export function hitungStatus(jam: JamBuka) {
  const { hari, menit } = sekarangWib();
  const ini = jam[HARI[hari]];
  if (ini && menit >= keMenit(ini.buka) && menit < keMenit(ini.tutup)) {
    return { buka: true, teks: `Buka sekarang, tutup ${ini.tutup.replace(":", ".")}`, hari };
  }
  if (ini && menit < keMenit(ini.buka)) {
    return { buka: false, teks: `Tutup, buka hari ini ${ini.buka.replace(":", ".")}`, hari };
  }
  for (let i = 1; i <= 7; i++) {
    const h = (hari + i) % 7;
    const j = jam[HARI[h]];
    if (j) {
      const kapan = i === 1 ? "besok" : HARI[h].charAt(0).toUpperCase() + HARI[h].slice(1);
      return { buka: false, teks: `Tutup, buka ${kapan} ${j.buka.replace(":", ".")}`, hari };
    }
  }
  return { buka: false, teks: "Tutup", hari };
}

export function StatusBuka({ jam, terang = false }: { jam: JamBuka; terang?: boolean }) {
  const [status, setStatus] = useState<ReturnType<typeof hitungStatus> | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStatus(hitungStatus(jam));
    const t = setInterval(() => setStatus(hitungStatus(jam)), 60000);
    return () => clearInterval(t);
  }, [jam]);

  return (
    <p
      role="status"
      className={`inline-flex min-h-9 items-center gap-2 rounded-lg px-3 text-sm font-bold ${
        terang ? "bg-white/15 text-white" : "bg-surface-2 text-ink"
      }`}
    >
      <span
        aria-hidden
        className={`size-2.5 rounded-full ${status === null ? "bg-current opacity-40" : status.buka ? "bg-[#5fd08e]" : "bg-[#f2b233]"}`}
      />
      {status?.teks ?? "Memeriksa jam buka..."}
    </p>
  );
}

export function TabelJam({ jam }: { jam: JamBuka }) {
  const [hariIni, setHariIni] = useState(-1);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHariIni(sekarangWib().hari);
  }, []);
  const urutan = [1, 2, 3, 4, 5, 6, 0];
  return (
    <table className="w-full text-sm">
      <caption className="sr-only">Jam buka</caption>
      <tbody>
        {urutan.map((h) => {
          const j = jam[HARI[h]];
          const ini = h === hariIni;
          return (
            <tr key={h} className={ini ? "font-bold text-brand-strong" : ""}>
              <th scope="row" className="py-1.5 text-left font-semibold">
                <span className="capitalize">{HARI[h]}</span>
                {ini && <span className="ml-1 text-xs font-bold">(hari ini)</span>}
              </th>
              <td className="py-1.5 text-right tabular-nums">{j ? `${j.buka.replace(":", ".")} - ${j.tutup.replace(":", ".")}` : "Tutup"}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
