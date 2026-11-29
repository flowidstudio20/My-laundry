import type { Metadata } from "next";
import Link from "next/link";
import { KakiPublik, KepalaPublik } from "@/components/publik/bingkai";
import { StatusBuka, TabelJam } from "@/components/publik/status-buka";
import { Kalkulator } from "@/components/publik/kalkulator";
import { IkonWa } from "@/components/ikon";
import { IlustrasiAntar, IlustrasiHero } from "@/components/publik/ilustrasi";
import { IkonDompet, IkonJam, IkonKaos, IkonLayanan, IkonMotor, IkonPin, IkonTetes } from "@/components/publik/ikon-laundry";
import { LABEL_SATUAN, rupiah } from "@/lib/format";
import { ambilDataPublik, situsUrl, type JamBuka } from "@/lib/publik";

export const metadata: Metadata = {
  title: { absolute: "Mecca Laundry | Laundry Kiloan & Satuan di Rimba Panjang, Kampar" },
  description:
    "Laundry kiloan dan satuan di Perumahan Graha Mustamindo Permai, Rimba Panjang, Tambang, Kampar. Cuci kering setrika, bedcover, selimut, dan antar-jemput. Cek harga dan status cucian online.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "Mecca Laundry",
    description: "Laundry kiloan & satuan di Rimba Panjang, Kampar. Antar-jemput dan cek status cucian online.",
    locale: "id_ID",
    type: "website",
  },
};

const NAMA_HARI: Record<string, string> = {
  senin: "Monday",
  selasa: "Tuesday",
  rabu: "Wednesday",
  kamis: "Thursday",
  jumat: "Friday",
  sabtu: "Saturday",
  minggu: "Sunday",
};

const JUDUL_KATEGORI = { kiloan: "Kiloan", satuan: "Satuan", tambahan: "Tambahan" } as const;

export default async function Beranda() {
  const { toko, layanan } = await ambilDataPublik();
  const jam = (toko.jam_buka ?? {}) as JamBuka;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "DryCleaningOrLaundry",
    name: toko.nama_toko,
    description: toko.tagline,
    url: situsUrl(),
    logo: `${situsUrl()}/logo-mecca.png`,
    image: `${situsUrl()}/logo-mecca.png`,
    telephone: `+${toko.no_wa}`,
    address: {
      "@type": "PostalAddress",
      streetAddress: toko.alamat,
      addressLocality: "Rimba Panjang",
      addressRegion: "Riau",
      postalCode: "28293",
      addressCountry: "ID",
    },
    ...(toko.lat && toko.lng ? { geo: { "@type": "GeoCoordinates", latitude: toko.lat, longitude: toko.lng } } : {}),
    hasMap: toko.link_maps,
    priceRange: "Rp",
    openingHoursSpecification: Object.entries(jam)
      .filter(([, j]) => j)
      .map(([h, j]) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: NAMA_HARI[h], opens: j!.buka, closes: j!.tutup })),
    makesOffer: layanan.map((l) => ({
      "@type": "Offer",
      itemOffered: { "@type": "Service", name: l.nama },
      price: l.harga,
      priceCurrency: "IDR",
    })),
  };

  const hargaKiloan = layanan.filter((l) => l.kategori === "kiloan" && l.satuan === "kg").map((l) => l.harga);
  const termurah = hargaKiloan.length ? Math.min(...hargaKiloan) : 0;

  const kategori = (["kiloan", "satuan", "tambahan"] as const)
    .map((k) => ({ k, isi: layanan.filter((l) => l.kategori === k) }))
    .filter((g) => g.isi.length);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      {/* Gradasi biru tua ke biru Mecca: meniru spanduk toko, jadi pelanggan langsung mengenali tokonya. */}
      <div className="bg-[linear-gradient(160deg,#0b4da2_0%,#083a7a_100%)] text-white">
        <KepalaPublik toko={toko} gelap />
        <section className="mx-auto grid max-w-5xl items-center gap-6 px-4 pb-20 pt-4 sm:pt-10 md:grid-cols-[1.1fr_1fr] md:pb-24">
          <div>
            <h1 className="font-script text-6xl leading-[1.05] sm:text-8xl">{toko.nama_toko}</h1>
            <p className="mt-4 max-w-xl text-lg text-white/90 sm:text-xl">
              {toko.tagline} di Rimba Panjang. Cuci, kering, setrika, wangi dan rapi. Bisa dijemput ke rumah.
            </p>
            <div className="mt-5">
              <StatusBuka jam={jam} terang />
            </div>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/pesan" className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-white px-5 font-bold text-[#083a7a] hover:bg-[#dbe8fb]">
                <IkonMotor className="size-5" />
                Pesan antar-jemput
              </Link>
              <Link href="/cek" className="inline-flex min-h-12 items-center rounded-lg border-2 border-white/70 px-5 font-bold text-white hover:bg-white/10">
                Cek status cucian
              </Link>
            </div>
          </div>
          <IlustrasiHero className="mx-auto w-full max-w-[22rem] md:max-w-none" />
        </section>
      </div>

      <main>
        {/* Empat keunggulan ini diambil dari tulisan di spanduk toko. */}
        <section aria-label="Keunggulan" className="relative z-10 mx-auto -mt-12 max-w-5xl px-4">
          <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line shadow-lg shadow-[#083a7a]/10 md:grid-cols-4">
            {[
              { Ikon: IkonKaos, judul: "Cuci kering setrika", teks: "Kiloan dan satuan" },
              { Ikon: IkonMotor, judul: "Antar-jemput", teks: "Langsung ke rumah" },
              { Ikon: IkonDompet, judul: "Harga hemat", teks: termurah ? `Mulai ${rupiah(termurah)}/kg` : "Cek daftar harga" },
              { Ikon: IkonTetes, judul: "Wangi & rapi", teks: "Dilipat siap pakai" },
            ].map(({ Ikon, judul, teks }) => (
              <li key={judul} className="flex items-center gap-3 bg-surface p-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">
                  <Ikon className="size-6" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold leading-tight">{judul}</span>
                  <span className="block text-xs text-muted">{teks}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section id="harga" aria-labelledby="h-harga" className="mx-auto grid max-w-5xl scroll-mt-4 gap-8 px-4 py-12 lg:grid-cols-[1.1fr_1fr] lg:items-start">
          <div>
            <h2 id="h-harga" className="text-3xl font-extrabold">Daftar harga</h2>
            <p className="mt-1 text-muted">Harga per kilo atau per potong. Lama pengerjaan dihitung sejak cucian diterima.</p>
            {kategori.length === 0 ? (
              <p className="mt-6 rounded-lg border border-dashed border-line p-6 text-center text-muted">
                Daftar harga sedang diperbarui. Tanya harga lewat WhatsApp dulu ya.
              </p>
            ) : (
              <div className="mt-6 grid gap-6">
                {kategori.map(({ k, isi }) => (
                  <div key={k}>
                    <h3 className="mb-2 text-sm font-bold text-brand-strong">{JUDUL_KATEGORI[k]}</h3>
                    <ul className="divide-y divide-line border-y border-line">
                      {isi.map((l) => (
                        <li key={l.id} className="flex items-center gap-3 py-3">
                          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
                            <IkonLayanan nama={l.nama} className="size-6" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className={`block font-bold ${k === "kiloan" ? "text-lg" : ""}`}>{l.nama}</span>
                            {l.deskripsi && <span className="block text-sm text-muted">{l.deskripsi}</span>}
                          </span>
                          <span className="shrink-0 text-right">
                            <span className={`block font-extrabold tabular-nums ${k === "kiloan" ? "text-lg" : ""}`}>
                              {rupiah(l.harga)}
                              <span className="text-sm font-semibold text-muted">/{LABEL_SATUAN[l.satuan]}</span>
                            </span>
                            {l.lama_hari > 0 && k !== "tambahan" && <span className="text-xs text-muted">{l.lama_hari} hari</span>}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="lg:sticky lg:top-4">
            <Kalkulator layanan={layanan} />
          </div>
        </section>

        <section aria-label="Antar-jemput dan stempel" className="bg-brand-soft">
          <div className="mx-auto grid max-w-5xl gap-8 px-4 py-12 md:grid-cols-2">
            <div>
              <IlustrasiAntar className="mb-4 w-48" />
              <h2 className="text-2xl font-extrabold">Malas keluar rumah? Kami jemput.</h2>
              <p className="mt-2 text-ink">
                {toko.gratis_antar_km > 0
                  ? <>Antar-jemput <b>gratis sampai {String(toko.gratis_antar_km).replace(".", ",")} km</b> dari toko.</>
                  : "Cucian bisa kami jemput dan antar ke rumah."}
                {toko.ongkir_per_km > 0 && <> Lebih jauh dari itu, ongkir {rupiah(toko.ongkir_per_km)} per km.</>}
              </p>
              <p className="mt-2 text-muted">Isi alamat dan jadwal, nanti kami kabari lewat WhatsApp sebelum berangkat.</p>
              <Link href="/pesan" className="btn-primary mt-5">Isi form jemput</Link>
            </div>
            <div className="card p-5">
              <h2 className="text-xl font-extrabold">Kartu stempel</h2>
              <p className="mt-1 text-muted">
                Setiap cucian diambil dapat 1 stempel. Kumpulkan {toko.target_stempel}, dapat <b className="text-ink">{toko.hadiah_stempel}</b> di cucian berikutnya.
              </p>
              <ol className="mt-4 grid grid-cols-5 gap-2" aria-label={`Contoh kartu ${toko.target_stempel} stempel`}>
                {Array.from({ length: toko.target_stempel }, (_, i) => (
                  <li
                    key={i}
                    className={`grid aspect-square place-items-center rounded-full border-2 text-sm font-bold ${
                      i === toko.target_stempel - 1 ? "border-brand bg-brand text-on-brand" : "border-dashed border-brand/40 text-brand-strong"
                    }`}
                  >
                    {i === toko.target_stempel - 1 ? "Hadiah" : i + 1}
                  </li>
                ))}
              </ol>
              <p className="mt-3 text-sm text-muted">Jumlah stempelmu tampil di halaman status cucian.</p>
            </div>
          </div>
        </section>

        <section id="lokasi" aria-labelledby="h-lokasi" className="mx-auto grid max-w-5xl scroll-mt-4 gap-8 px-4 py-12 md:grid-cols-[1.3fr_1fr]">
          <div className="order-2 md:order-1">
            {toko.lat && toko.lng ? (
              <iframe
                title="Peta lokasi Mecca Laundry"
                src={`https://maps.google.com/maps?q=${toko.lat},${toko.lng}&z=16&output=embed`}
                width={640}
                height={400}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="aspect-[16/10] h-auto w-full rounded-xl border border-line"
              />
            ) : null}
          </div>
          <div className="order-1 md:order-2">
            <h2 id="h-lokasi" className="text-3xl font-extrabold">Lokasi & jam buka</h2>
            <p className="mt-3 flex gap-2">
              <IkonPin className="mt-0.5 size-5 shrink-0 text-brand" />
              <span>{toko.alamat}</span>
            </p>
            <div className="mt-3 flex items-center gap-2">
              <IkonJam className="size-5 shrink-0 text-brand" />
              <StatusBuka jam={jam} />
            </div>
            <div className="mt-4">
              <TabelJam jam={jam} />
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <a href={toko.link_maps} target="_blank" rel="noopener" className="btn-primary">
                Petunjuk arah
              </a>
              <a href={`https://wa.me/${toko.no_wa}`} target="_blank" rel="noopener" className="btn-line">
                <IkonWa className="size-5" /> Chat WA
              </a>
            </div>
          </div>
        </section>
      </main>

      <KakiPublik toko={toko} />
    </>
  );
}
