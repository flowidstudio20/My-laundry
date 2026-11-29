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

- Login memakai **nama pengguna**, tanpa email. Di belakang layar `isra` menjadi `isra@meccalaundry.app` (tidak ada email yang dikirim).
- Pemilik menambah akun karyawan dan mengganti kata sandi di **Lainnya → Akun karyawan** (lewat Edge Function `kelola-akun`, kode di `supabase/functions/`).
- Akun baru selalu nonaktif sampai pemilik mengaktifkannya di **Lainnya → Akun karyawan**. Pemilik pertama diaktifkan lewat SQL:
  `update profil set peran = 'pemilik', aktif = true where id = (select id from auth.users where email = 'admin@meccalaundry.app');`
- Pasang ke layar utama: menu Chrome → **Tambahkan ke layar utama**.
- Printer: **Lainnya → Printer**, sambungkan `RPP02N` lewat Bluetooth. Bila gagal, pasang RawBT sebagai cadangan.
- Ikon tab dan aplikasi diambil dari logo Mecca Laundry: `src/app/icon.png`, `src/app/apple-icon.png`, `src/app/favicon.ico`, `public/ikon-*.png`.

## Online di Vercel (tahap 5)

1. Daftar di https://vercel.com dengan akun GitHub, lalu **Add New → Project → Import** repo `My-laundry`.
2. Di **Environment Variables** isi:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `NEXT_PUBLIC_SITE_URL` = alamat website, misal `https://mecca-laundry.vercel.app`
3. Klik **Deploy**. Setiap push ke `main` otomatis meng-update website.
4. `vercel.json` menjalankan `/api/jaga` sekali sehari supaya database Supabase gratis tidak tertidur.
