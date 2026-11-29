-- Ketentuan yang dicetak di struk dan tampil di halaman status cucian.
alter table public.pengaturan
  add column ketentuan_nota text not null
  default 'Cucian yang tidak diambil dalam 30 hari setelah selesai berada di luar tanggung jawab Mecca Laundry.'
  check (char_length(ketentuan_nota) <= 400);
