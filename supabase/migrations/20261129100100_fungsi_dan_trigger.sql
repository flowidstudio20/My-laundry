-- Mecca Laundry: fungsi bantu dan trigger

-- Fungsi bantu peran (schema private, tidak terbuka lewat API) ------------

create or replace function private.peran_saya()
returns public.peran
language sql
stable
security definer
set search_path = ''
as $$
  select p.peran
  from public.profil p
  where p.id = (select auth.uid()) and p.aktif
$$;

create or replace function private.is_staf()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profil p
    where p.id = (select auth.uid()) and p.aktif
  )
$$;

create or replace function private.is_pemilik()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profil p
    where p.id = (select auth.uid()) and p.aktif and p.peran = 'pemilik'
  )
$$;

grant usage on schema private to authenticated;
grant execute on function private.peran_saya(), private.is_staf(), private.is_pemilik() to authenticated;
revoke execute on function private.peran_saya(), private.is_staf(), private.is_pemilik() from public, anon;

-- Nomor WA: 0812... / 812... / +62 812... -> 62812... ---------------------

create or replace function private.normalisasi_wa(nomor text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when d like '62%' then d
    when d like '0%' then '62' || substr(d, 2)
    when d like '8%' then '62' || d
    else d
  end
  from (select regexp_replace(coalesce(nomor, ''), '[^0-9]', '', 'g') as d) s
$$;

create or replace function private.trg_normalisasi_wa()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.no_wa := private.normalisasi_wa(new.no_wa);
  return new;
end;
$$;

create trigger pelanggan_normalisasi_wa
  before insert or update of no_wa on public.pelanggan
  for each row execute function private.trg_normalisasi_wa();

create trigger pesanan_normalisasi_wa
  before insert or update of no_wa on public.pesanan
  for each row execute function private.trg_normalisasi_wa();

-- Profil otomatis untuk akun baru (nonaktif) ----------------------------

create or replace function private.trg_profil_baru()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profil (id, nama)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'nama', split_part(new.email, '@', 1)));
  return new;
end;
$$;

create trigger auth_user_profil_baru
  after insert on auth.users
  for each row execute function private.trg_profil_baru();

-- Profil: hanya pemilik yang boleh mengubah peran/aktif ------------------

create or replace function private.trg_jaga_profil()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.uid()) is not null and not private.is_pemilik() then
    if new.peran is distinct from old.peran or new.aktif is distinct from old.aktif then
      raise exception 'Hanya pemilik yang bisa mengubah peran atau status akun';
    end if;
  end if;
  return new;
end;
$$;

create trigger profil_jaga
  before update on public.profil
  for each row execute function private.trg_jaga_profil();

-- Nota: hitung total, cap waktu, batasan karyawan ------------------------

create or replace function private.trg_nota_sebelum()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  dibatasi boolean := (select auth.uid()) is not null and not private.is_pemilik();
begin
  if tg_op = 'INSERT' then
    if dibatasi and new.diskon <> 0 then
      raise exception 'Hanya pemilik yang bisa memberi diskon';
    end if;
    if dibatasi and new.status = 'batal' then
      raise exception 'Hanya pemilik yang bisa membatalkan nota';
    end if;
    new.dibuat_oleh := coalesce((select auth.uid()), new.dibuat_oleh);
    new.total := 0;
  else
    if dibatasi and new.diskon is distinct from old.diskon then
      raise exception 'Hanya pemilik yang bisa mengubah diskon';
    end if;
    if dibatasi and new.status = 'batal' and old.status <> 'batal' then
      raise exception 'Hanya pemilik yang bisa membatalkan nota';
    end if;
    new.kode := old.kode;
    new.token := old.token;
    new.dibuat_oleh := old.dibuat_oleh;
    new.dibuat_pada := old.dibuat_pada;
    new.total := greatest(
      coalesce((select sum(i.subtotal) from public.nota_item i where i.nota_id = new.id), 0) - new.diskon,
      0
    );
    new.diperbarui_pada := now();
  end if;

  if new.status = 'selesai' and (tg_op = 'INSERT' or old.status <> 'selesai') then
    new.selesai_pada := now();
  end if;
  if new.status_bayar = 'lunas' and (tg_op = 'INSERT' or old.status_bayar <> 'lunas') then
    new.dibayar_pada := now();
  elsif new.status_bayar = 'belum' then
    new.dibayar_pada := null;
  end if;
  return new;
end;
$$;

create trigger nota_sebelum
  before insert or update on public.nota
  for each row execute function private.trg_nota_sebelum();

-- Riwayat status + stempel pelanggan ------------------------------------

create or replace function private.trg_nota_sesudah()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.riwayat_status (nota_id, status, dibuat_oleh)
    values (new.id, new.status, (select auth.uid()));
  end if;

  if new.status = 'selesai' and (tg_op = 'INSERT' or old.status <> 'selesai') then
    update public.pelanggan set stempel = stempel + 1 where id = new.pelanggan_id;
  end if;
  return null;
end;
$$;

create trigger nota_sesudah
  after insert or update on public.nota
  for each row execute function private.trg_nota_sesudah();

-- Item nota: harga dari daftar layanan untuk karyawan, total diperbarui --

create or replace function private.trg_item_sebelum()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.uid()) is not null and not private.is_pemilik() then
    if new.layanan_id is null then
      raise exception 'Karyawan hanya bisa memakai layanan dari daftar harga';
    end if;
    select l.harga, l.nama, l.satuan
      into new.harga, new.nama_layanan, new.satuan
    from public.layanan l
    where l.id = new.layanan_id;
  end if;
  return new;
end;
$$;

create trigger nota_item_sebelum
  before insert or update on public.nota_item
  for each row execute function private.trg_item_sebelum();

create or replace function private.trg_item_sesudah()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- memicu nota_sebelum untuk menghitung ulang total
  if tg_op in ('UPDATE', 'DELETE') then
    update public.nota set diperbarui_pada = now() where id = old.nota_id;
  end if;
  if tg_op in ('INSERT', 'UPDATE') and (tg_op = 'INSERT' or new.nota_id <> old.nota_id) then
    update public.nota set diperbarui_pada = now() where id = new.nota_id;
  end if;
  return null;
end;
$$;

create trigger nota_item_sesudah
  after insert or update or delete on public.nota_item
  for each row execute function private.trg_item_sesudah();

-- Pengaturan: cap waktu --------------------------------------------------

create or replace function private.trg_diperbarui()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.diperbarui_pada := now();
  return new;
end;
$$;

create trigger pengaturan_diperbarui
  before update on public.pengaturan
  for each row execute function private.trg_diperbarui();

-- Fungsi publik untuk pelanggan (tanpa login) ----------------------------

-- Halaman status nota dari QR / link: /n/<token>
create or replace function public.cek_nota(p_token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'kode', n.kode,
    'nama', split_part(p.nama, ' ', 1),
    'status', n.status,
    'status_bayar', n.status_bayar,
    'total', n.total,
    'diskon', n.diskon,
    'express', n.express,
    'antar', n.antar,
    'jumlah_item', n.jumlah_item,
    'estimasi_selesai', n.estimasi_selesai,
    'dibuat_pada', n.dibuat_pada,
    'selesai_pada', n.selesai_pada,
    'stempel', p.stempel,
    'item', coalesce((
      select jsonb_agg(jsonb_build_object(
        'nama', i.nama_layanan, 'satuan', i.satuan, 'harga', i.harga,
        'jumlah', i.jumlah, 'subtotal', i.subtotal) order by i.id)
      from public.nota_item i where i.nota_id = n.id), '[]'::jsonb),
    'riwayat', coalesce((
      select jsonb_agg(jsonb_build_object('status', r.status, 'waktu', r.dibuat_pada)
        order by r.dibuat_pada)
      from public.riwayat_status r where r.nota_id = n.id), '[]'::jsonb)
  )
  from public.nota n
  join public.pelanggan p on p.id = n.pelanggan_id
  where n.token = p_token
$$;

-- Halaman cek manual: nomor nota + 4 digit terakhir nomor HP -> token
create or replace function public.cari_nota(p_kode text, p_hp4 text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select n.token
  from public.nota n
  join public.pelanggan p on p.id = n.pelanggan_id
  where upper(n.kode) = upper(trim(p_kode))
    and char_length(p_hp4) = 4
    and right(p.no_wa, 4) = p_hp4
$$;

revoke execute on function public.cek_nota(text), public.cari_nota(text, text) from public;
grant execute on function public.cek_nota(text), public.cari_nota(text, text) to anon, authenticated;

-- Laporan pendapatan (khusus pemilik) -----------------------------------

create or replace function public.laporan_pendapatan(p_dari date, p_sampai date)
returns table (tanggal date, jumlah_nota bigint, pendapatan bigint, belum_dibayar bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_pemilik() then
    raise exception 'Laporan hanya untuk pemilik';
  end if;
  return query
  select (n.dibuat_pada at time zone 'Asia/Jakarta')::date as tanggal,
         count(*) as jumlah_nota,
         coalesce(sum(n.total) filter (where n.status_bayar = 'lunas'), 0)::bigint as pendapatan,
         coalesce(sum(n.total) filter (where n.status_bayar = 'belum'), 0)::bigint as belum_dibayar
  from public.nota n
  where n.status <> 'batal'
    and (n.dibuat_pada at time zone 'Asia/Jakarta')::date between p_dari and p_sampai
  group by 1
  order by 1;
end;
$$;

revoke execute on function public.laporan_pendapatan(date, date) from public, anon;
grant execute on function public.laporan_pendapatan(date, date) to authenticated;
