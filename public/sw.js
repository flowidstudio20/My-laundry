// Service worker sederhana supaya aplikasi admin bisa dipasang di layar utama HP.
// Data selalu diambil dari internet (tidak ada cache), supaya nota dan status tidak basi.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  if (e.request.mode !== "navigate") return;
  e.respondWith(
    fetch(e.request).catch(
      () =>
        new Response(
          '<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Tidak ada internet</title><body style="font-family:sans-serif;padding:24px;background:#eef3fa;color:#0f1b2d"><h1 style="font-size:20px">Tidak ada koneksi internet</h1><p>Aplikasi Mecca Laundry butuh internet untuk membuka nota. Sambungkan data atau Wi-Fi, lalu muat ulang.</p></body></html>',
          { headers: { "Content-Type": "text/html; charset=utf-8" } },
        ),
    ),
  );
});
