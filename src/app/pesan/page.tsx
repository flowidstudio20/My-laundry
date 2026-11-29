import type { Metadata } from "next";
import { KakiPublik, KepalaPublik } from "@/components/publik/bingkai";
import { FormPesan } from "@/components/publik/form-pesan";
import { ambilDataPublik } from "@/lib/publik";
import { rupiah } from "@/lib/format";

export const metadata: Metadata = {
  title: "Pesan antar-jemput",
  description: "Minta cucian dijemput ke rumah oleh Mecca Laundry, Rimba Panjang, Kampar.",
  alternates: { canonical: "/pesan" },
};

export default async function Halaman() {
  const { toko, layanan } = await ambilDataPublik();
  return (
    <>
      <KepalaPublik toko={toko} />
      <main className="mx-auto max-w-md px-4 py-10">
        <h1 className="text-3xl font-extrabold">Pesan antar-jemput</h1>
        <p className="mt-2 text-muted">
          {toko.gratis_antar_km > 0 ? `Gratis sampai ${String(toko.gratis_antar_km).replace(".", ",")} km dari toko` : "Kami jemput ke rumah"}
          {toko.ongkir_per_km > 0 ? `, setelahnya ${rupiah(toko.ongkir_per_km)} per km.` : "."} Kami konfirmasi lewat WhatsApp sebelum berangkat.
        </p>
        <FormPesan noWaToko={toko.no_wa} layanan={layanan.filter((l) => l.kategori !== "tambahan").map((l) => l.nama)} />
      </main>
      <KakiPublik toko={toko} />
    </>
  );
}
