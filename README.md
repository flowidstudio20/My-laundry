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
