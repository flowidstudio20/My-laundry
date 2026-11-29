import type { Metadata } from "next";
import { KakiPublik, KepalaPublik } from "@/components/publik/bingkai";
import { FormCek } from "@/components/publik/form-cek";
import { ambilDataPublik } from "@/lib/publik";
import { IlustrasiCek } from "@/components/publik/ilustrasi";

export const metadata: Metadata = {
  title: "Cek status cucian",
  description: "Cek status cucian Mecca Laundry dengan nomor nota dan 4 angka terakhir nomor HP.",
  alternates: { canonical: "/cek" },
};

export default async function Halaman() {
  const { toko } = await ambilDataPublik();
  return (
    <>
      <KepalaPublik toko={toko} />
      <main className="mx-auto max-w-md px-4 py-10">
        <div className="mb-4 flex justify-center rounded-2xl bg-brand py-6">
          <IlustrasiCek className="w-40" />
        </div>
        <h1 className="text-3xl font-extrabold">Cek status cucian</h1>
        <p className="mt-2 text-muted">
          Nomor nota ada di struk, misal <b className="text-ink">MCL-0012</b>. Biasanya link status juga sudah dikirim lewat WhatsApp.
        </p>
        <FormCek noWaToko={toko.no_wa} />
      </main>
      <KakiPublik toko={toko} />
    </>
  );
}
