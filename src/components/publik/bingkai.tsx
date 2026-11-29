import Link from "next/link";
import { IkonWa } from "@/components/ikon";
import { tampilWa } from "@/lib/format";
import type { DataPublik } from "@/lib/publik";

export function KepalaPublik({ toko, gelap = false }: { toko: DataPublik["toko"]; gelap?: boolean }) {
  return (
    <header className={gelap ? "text-white" : "border-b border-line bg-surface text-ink"}>
      <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
        {/* Di beranda, nama toko besar sudah ada di bawahnya, jadi header tidak mengulanginya. */}
        {gelap ? (
          <span className="mr-auto" />
        ) : (
          <Link href="/" className="mr-auto font-script text-3xl leading-none" aria-label={`${toko.nama_toko}, ke beranda`}>
            {toko.nama_toko}
          </Link>
        )}
        <nav aria-label="Menu" className="hidden items-center gap-1 text-sm font-semibold sm:flex">
          <Link href="/#harga" className={`rounded-lg px-3 py-2 ${gelap ? "hover:bg-white/15" : "hover:bg-surface-2"}`}>
            Harga
          </Link>
          <Link href="/#lokasi" className={`rounded-lg px-3 py-2 ${gelap ? "hover:bg-white/15" : "hover:bg-surface-2"}`}>
            Lokasi
          </Link>
          <Link href="/cek" className={`rounded-lg px-3 py-2 ${gelap ? "hover:bg-white/15" : "hover:bg-surface-2"}`}>
            Cek cucian
          </Link>
        </nav>
        {/* Pintu masuk untuk pemilik dan karyawan ke aplikasi kasir. */}
        <Link
          href="/admin"
          className={`inline-flex min-h-11 items-center rounded-lg border-2 px-3 text-sm font-bold ${
            gelap ? "border-white/70 text-white hover:bg-white/10" : "border-line text-ink hover:bg-surface-2"
          }`}
        >
          Masuk
        </Link>
        <a
          href={`https://wa.me/${toko.no_wa}`}
          target="_blank"
          rel="noopener"
          className={`inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-bold ${
            gelap ? "bg-white text-[#083a7a] hover:bg-[#dbe8fb]" : "bg-brand text-on-brand hover:bg-brand-strong"
          }`}
        >
          <IkonWa className="size-5" />
          Chat WA
        </a>
      </div>
    </header>
  );
}

export function KakiPublik({ toko }: { toko: DataPublik["toko"] }) {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto grid max-w-5xl gap-6 px-4 py-8 text-sm sm:grid-cols-[1.4fr_1fr]">
        <div>
          <p className="font-script text-3xl text-brand">{toko.nama_toko}</p>
          <p className="mt-2 text-muted">{toko.alamat}</p>
          <p className="mt-1">
            WhatsApp{" "}
            <a href={`https://wa.me/${toko.no_wa}`} className="font-semibold text-brand underline" target="_blank" rel="noopener">
              {tampilWa(toko.no_wa)}
            </a>
          </p>
        </div>
        <nav aria-label="Tautan bawah">
          <ul className="grid gap-2">
            <li><Link href="/pesan" className="font-semibold hover:underline">Pesan antar-jemput</Link></li>
            <li><Link href="/cek" className="font-semibold hover:underline">Cek status cucian</Link></li>
            <li><a href={toko.link_maps} target="_blank" rel="noopener" className="font-semibold hover:underline">Buka di Google Maps</a></li>
            <li><Link href="/masuk" className="text-muted hover:underline">Masuk untuk karyawan</Link></li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
