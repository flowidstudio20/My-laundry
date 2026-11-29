import type { Metadata } from "next";
import { Suspense } from "react";
import { KakiPublik, KepalaPublik } from "@/components/publik/bingkai";
import { StatusNota } from "@/components/publik/status-nota";
import { ambilDataPublik } from "@/lib/publik";

export const metadata: Metadata = {
  title: "Status cucian",
  robots: { index: false, follow: false },
};

export default async function Halaman() {
  const { toko, qrisUrl } = await ambilDataPublik();
  return (
    <>
      <KepalaPublik toko={toko} />
      <main className="mx-auto max-w-xl px-4 py-6">
        <Suspense fallback={<p role="status" className="py-10 text-center text-muted">Memuat status cucian...</p>}>
          <StatusNota noWaToko={toko.no_wa} targetStempel={toko.target_stempel} hadiah={toko.hadiah_stempel} qrisUrl={qrisUrl} ketentuan={toko.ketentuan_nota} />
        </Suspense>
      </main>
      <KakiPublik toko={toko} />
    </>
  );
}
