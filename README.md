# Mecca Laundry

Website pelanggan dan aplikasi admin (PWA) untuk Mecca Laundry, Rimba Panjang, Kampar.

- **Next.js** (App Router, TypeScript, Tailwind)
- **Supabase**: database, login admin, penyimpanan foto
- **Vercel**: hosting

Rancangan lengkap ada di [`rancangan/rancangan-mecca-laundry.html`](rancangan/rancangan-mecca-laundry.html).

## Menjalankan di komputer

1. Salin `.env.example` menjadi `.env.local`, lalu isi URL dan publishable key dari Supabase.
2. Jalankan:

```bash
npm install
npm run dev
```

3. Buka http://localhost:3000

## Aplikasi admin (tahap 3)

- Buka `/masuk` di Chrome Android. Akun baru selalu nonaktif sampai pemilik mengaktifkannya di **Lainnya → Akun karyawan**.
- Akun pemilik pertama diaktifkan sekali lewat SQL setelah mendaftar:
  `update profil set peran = 'pemilik', aktif = true where id = (select id from auth.users where email = '<email pemilik>');`
- Pasang ke layar utama: menu Chrome → **Tambahkan ke layar utama**.
- Printer: **Lainnya → Printer**, sambungkan `RPP02N` lewat Bluetooth. Bila gagal, pasang RawBT sebagai cadangan.
- Ikon aplikasi (`src/lib/ikon/gambar.tsx`) masih sementara, ganti dengan logo asli.
