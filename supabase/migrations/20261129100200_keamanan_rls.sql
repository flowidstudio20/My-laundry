-- Mecca Laundry: hak akses dan Row Level Security
-- Pelanggan (anon) hanya bisa: baca pengaturan & layanan aktif, kirim pesanan,
-- dan memanggil cek_nota / cari_nota. Data lain khusus staf yang aktif.

alter table public.profil enable row level security;
alter table public.pengaturan enable row level security;
alter table public.layanan enable row level security;
alter table public.pelanggan enable row level security;
alter table public.nota enable row level security;
alter table public.nota_item enable row level security;
alter table public.riwayat_status enable row level security;
alter table public.foto_nota enable row level security;
alter table public.pesanan enable row level security;

-- Hak dasar tabel -------------------------------------------------------

revoke all on all tables in schema public from anon, authenticated;
revoke all on sequence public.nota_nomor_seq from anon, authenticated;

grant select on public.pengaturan, public.layanan to anon;
grant insert on public.pesanan to anon;

grant select, update on public.profil to authenticated;
grant select, update on public.pengaturan to authenticated;
grant select, insert, update, delete on public.layanan to authenticated;
grant select, insert, update, delete on public.pelanggan to authenticated;
grant select, insert, update, delete on public.nota to authenticated;
grant select, insert, update, delete on public.nota_item to authenticated;
grant select on public.riwayat_status to authenticated;
grant select, insert, delete on public.foto_nota to authenticated;
grant select, insert, update, delete on public.pesanan to authenticated;
grant usage on sequence public.nota_nomor_seq to authenticated;

-- profil ----------------------------------------------------------------

create policy "staf melihat semua profil" on public.profil
  for select to authenticated
  using ((select private.is_staf()) or id = (select auth.uid()));

create policy "ubah profil sendiri atau oleh pemilik" on public.profil
  for update to authenticated
  using (id = (select auth.uid()) or (select private.is_pemilik()))
  with check (id = (select auth.uid()) or (select private.is_pemilik()));

-- pengaturan ------------------------------------------------------------

create policy "semua orang membaca pengaturan" on public.pengaturan
  for select to anon, authenticated
  using (true);

create policy "pemilik mengubah pengaturan" on public.pengaturan
  for update to authenticated
  using ((select private.is_pemilik()))
  with check ((select private.is_pemilik()));

-- layanan ---------------------------------------------------------------

create policy "publik membaca layanan aktif" on public.layanan
  for select to anon
  using (aktif);

create policy "staf membaca semua layanan" on public.layanan
  for select to authenticated
  using (aktif or (select private.is_staf()));

create policy "pemilik menambah layanan" on public.layanan
  for insert to authenticated
  with check ((select private.is_pemilik()));

create policy "pemilik mengubah layanan" on public.layanan
  for update to authenticated
  using ((select private.is_pemilik()))
  with check ((select private.is_pemilik()));

create policy "pemilik menghapus layanan" on public.layanan
  for delete to authenticated
  using ((select private.is_pemilik()));

-- pelanggan -------------------------------------------------------------

create policy "staf membaca pelanggan" on public.pelanggan
  for select to authenticated using ((select private.is_staf()));

create policy "staf menambah pelanggan" on public.pelanggan
  for insert to authenticated with check ((select private.is_staf()));

create policy "staf mengubah pelanggan" on public.pelanggan
  for update to authenticated
  using ((select private.is_staf())) with check ((select private.is_staf()));

create policy "pemilik menghapus pelanggan" on public.pelanggan
  for delete to authenticated using ((select private.is_pemilik()));

-- nota ------------------------------------------------------------------

create policy "staf membaca nota" on public.nota
  for select to authenticated using ((select private.is_staf()));

create policy "staf membuat nota" on public.nota
  for insert to authenticated with check ((select private.is_staf()));

create policy "staf mengubah nota" on public.nota
  for update to authenticated
  using ((select private.is_staf())) with check ((select private.is_staf()));

create policy "pemilik menghapus nota" on public.nota
  for delete to authenticated using ((select private.is_pemilik()));

-- nota_item -------------------------------------------------------------

create policy "staf membaca item" on public.nota_item
  for select to authenticated using ((select private.is_staf()));

create policy "staf menambah item" on public.nota_item
  for insert to authenticated with check ((select private.is_staf()));

create policy "staf mengubah item" on public.nota_item
  for update to authenticated
  using ((select private.is_staf())) with check ((select private.is_staf()));

create policy "staf menghapus item" on public.nota_item
  for delete to authenticated using ((select private.is_staf()));

-- riwayat_status (diisi trigger) ----------------------------------------

create policy "staf membaca riwayat" on public.riwayat_status
  for select to authenticated using ((select private.is_staf()));

-- foto_nota -------------------------------------------------------------

create policy "staf membaca foto" on public.foto_nota
  for select to authenticated using ((select private.is_staf()));

create policy "staf menambah foto" on public.foto_nota
  for insert to authenticated with check ((select private.is_staf()));

create policy "pemilik menghapus foto" on public.foto_nota
  for delete to authenticated using ((select private.is_pemilik()));

-- pesanan ---------------------------------------------------------------

create policy "siapa saja mengirim pesanan baru" on public.pesanan
  for insert to anon, authenticated
  with check (status = 'baru' and nota_id is null);

create policy "staf membaca pesanan" on public.pesanan
  for select to authenticated using ((select private.is_staf()));

create policy "staf mengubah pesanan" on public.pesanan
  for update to authenticated
  using ((select private.is_staf())) with check ((select private.is_staf()));

create policy "pemilik menghapus pesanan" on public.pesanan
  for delete to authenticated using ((select private.is_pemilik()));

-- Storage: foto bukti (privat) dan aset publik (QRIS, logo) -------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('foto-nota', 'foto-nota', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('aset', 'aset', true, 2097152, array['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'])
on conflict (id) do nothing;

create policy "staf membaca foto nota" on storage.objects
  for select to authenticated
  using (bucket_id = 'foto-nota' and (select private.is_staf()));

create policy "staf mengunggah foto nota" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'foto-nota' and (select private.is_staf()));

create policy "pemilik menghapus foto nota" on storage.objects
  for delete to authenticated
  using (bucket_id = 'foto-nota' and (select private.is_pemilik()));

create policy "pemilik mengunggah aset" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'aset' and (select private.is_pemilik()));

create policy "pemilik mengganti aset" on storage.objects
  for update to authenticated
  using (bucket_id = 'aset' and (select private.is_pemilik()))
  with check (bucket_id = 'aset' and (select private.is_pemilik()));

create policy "pemilik menghapus aset" on storage.objects
  for delete to authenticated
  using (bucket_id = 'aset' and (select private.is_pemilik()));
