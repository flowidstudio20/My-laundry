-- Mecca Laundry: data awal. Harga layanan masih CONTOH, ubah lewat admin.

insert into public.pengaturan (
  id, nama_toko, tagline, alamat, no_wa, link_maps, lat, lng,
  jam_buka, target_stempel, hadiah_stempel, gratis_antar_km, ongkir_per_km, template_wa
) values (
  1,
  'Mecca Laundry',
  'Laundry Kiloan & Satuan',
  'Jl. Sepakat, Perumahan Graha Mustamindo Permai 3 Blok H No. 1, Rimba Panjang, Kec. Tambang, Kabupaten Kampar, Riau 28293',
  '6283113043873',
  'https://maps.google.com/?cid=4282377352918616000',
  0.4586851,
  101.3503886,
  '{
    "senin":  {"buka": "07:00", "tutup": "21:30"},
    "selasa": {"buka": "07:00", "tutup": "21:30"},
    "rabu":   {"buka": "07:00", "tutup": "21:30"},
    "kamis":  {"buka": "07:00", "tutup": "21:30"},
    "jumat":  {"buka": "07:00", "tutup": "21:30"},
    "sabtu":  {"buka": "07:00", "tutup": "21:30"},
    "minggu": {"buka": "07:00", "tutup": "21:30"}
  }'::jsonb,
  10,
  'Gratis cuci kering setrika 3 kg',
  2,
  2000,
  jsonb_build_object(
    'nota_baru',  E'Halo Kak {nama} 👋\nCucian Kakak sudah kami terima dengan nota *{kode}*.\n{rincian}\nTotal: *{total}* ({bayar})\nPerkiraan selesai: {estimasi}\nCek status: {link}\nTerima kasih, Mecca Laundry 💙',
    'diproses',   E'Halo Kak {nama} 👋\nCucian Kakak (nota *{kode}*) sedang *{status}* 🧺\nCek status: {link}\nMecca Laundry 💙',
    'siap',       E'Halo Kak {nama} 👋\nCucian Kakak dengan nota *{kode}* sudah *SIAP DIAMBIL* ✅\nTotal: {total} ({bayar})\nCek & bayar QRIS: {link}\nTerima kasih, Mecca Laundry 💙',
    'siap_antar', E'Halo Kak {nama} 👋\nCucian Kakak dengan nota *{kode}* sudah selesai dan *segera kami antar* 🛵\nTotal: {total} ({bayar})\nMecca Laundry 💙',
    'tagihan',    E'Halo Kak {nama} 👋\nMengingatkan pembayaran nota *{kode}* sebesar *{total}*.\nBisa bayar tunai, transfer, atau QRIS: {link}\nTerima kasih 🙏',
    'belum_ambil', E'Halo Kak {nama} 👋\nCucian Kakak dengan nota *{kode}* sudah siap sejak beberapa hari lalu dan belum diambil. Kami tunggu kedatangannya ya 😊\nMecca Laundry 💙',
    'terima_kasih', E'Terima kasih Kak {nama} sudah laundry di Mecca Laundry 💙\nStempel Kakak sekarang {stempel}/{target}.\nKalau puas, bantu kami dengan ulasan di Google ya ⭐: {ulasan}'
  )
);

insert into public.layanan (nama, deskripsi, kategori, satuan, harga, lama_hari, urutan) values
  ('Cuci Kering Setrika', 'Dicuci, dikeringkan, disetrika, dan dilipat rapi', 'kiloan', 'kg', 7000, 2, 1),
  ('Cuci Kering Lipat', 'Dicuci, dikeringkan, dan dilipat tanpa setrika', 'kiloan', 'kg', 5000, 2, 2),
  ('Setrika Saja', 'Pakaian bersih dari rumah, kami setrika dan lipat', 'kiloan', 'kg', 4000, 1, 3),
  ('Express 1 Hari', 'Tambahan biaya supaya selesai dalam 1 hari', 'tambahan', 'kg', 3000, 1, 4),
  ('Bedcover Besar', 'Bedcover ukuran queen/king', 'satuan', 'pcs', 25000, 3, 5),
  ('Bedcover Kecil', 'Bedcover ukuran single', 'satuan', 'pcs', 20000, 3, 6),
  ('Selimut', 'Selimut tebal atau tipis', 'satuan', 'pcs', 15000, 3, 7),
  ('Sprei', 'Satu set sprei dan sarung bantal', 'satuan', 'pcs', 10000, 2, 8),
  ('Jaket Tebal', 'Jaket, hoodie tebal, atau jas', 'satuan', 'pcs', 15000, 3, 9),
  ('Boneka', 'Boneka kecil sampai sedang', 'satuan', 'pcs', 15000, 3, 10);
