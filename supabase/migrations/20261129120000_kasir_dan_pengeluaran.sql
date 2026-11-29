-- Tutup kasir harian dan pencatatan pengeluaran.

-- 1. Siapa yang menerima pembayaran nota ---------------------------------

alter table public.nota add column dibayar_oleh uuid references public.profil(id) on delete set null;
create index nota_dibayar_oleh_idx on public.nota (dibayar_oleh);
create index nota_dibayar_pada_idx on public.nota (dibayar_pada);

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
    new.dibayar_oleh := coalesce((select auth.uid()), new.dibayar_oleh);
  elsif new.status_bayar = 'lunas' then
    -- penerima dan waktu bayar tidak bisa diubah setelah lunas
    new.dibayar_pada := old.dibayar_pada;
    new.dibayar_oleh := old.dibayar_oleh;
  else
    new.dibayar_pada := null;
    new.dibayar_oleh := null;
  end if;
  return new;
end;
$$;

-- 2. Pengeluaran ----------------------------------------------------------

create table public.pengeluaran (
  id bigint generated always as identity primary key,
  tanggal date not null default (now() at time zone 'Asia/Jakarta')::date,
  kategori text not null check (char_length(kategori) between 2 and 40),
  keterangan text not null default '' check (char_length(keterangan) <= 200),
  jumlah integer not null check (jumlah > 0),
  metode_bayar public.metode_bayar not null default 'tunai',
  dibuat_oleh uuid references public.profil(id) on delete set null,
  dibuat_pada timestamptz not null default now()
);
create index pengeluaran_tanggal_idx on public.pengeluaran (tanggal);
create index pengeluaran_dibuat_oleh_idx on public.pengeluaran (dibuat_oleh);

create or replace function private.trg_pengeluaran_sebelum()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.uid()) is not null then
    new.dibuat_oleh := (select auth.uid());
    -- karyawan hanya mencatat pengeluaran hari ini
    if not private.is_pemilik() then
      new.tanggal := (now() at time zone 'Asia/Jakarta')::date;
    end if;
  end if;
  return new;
end;
$$;

create trigger pengeluaran_sebelum
  before insert on public.pengeluaran
  for each row execute function private.trg_pengeluaran_sebelum();

alter table public.pengeluaran enable row level security;
grant select, insert, update, delete on public.pengeluaran to authenticated;

create policy "pemilik semua, karyawan miliknya" on public.pengeluaran
  for select to authenticated
  using ((select private.is_pemilik()) or ((select private.is_staf()) and dibuat_oleh = (select auth.uid())));

create policy "staf mencatat pengeluaran" on public.pengeluaran
  for insert to authenticated with check ((select private.is_staf()));

create policy "pemilik mengubah pengeluaran" on public.pengeluaran
  for update to authenticated
  using ((select private.is_pemilik())) with check ((select private.is_pemilik()));

create policy "pemilik menghapus pengeluaran" on public.pengeluaran
  for delete to authenticated using ((select private.is_pemilik()));

-- 3. Tutup kasir ----------------------------------------------------------

create table public.tutup_kasir (
  id bigint generated always as identity primary key,
  tanggal date not null,
  modal_awal integer not null default 0 check (modal_awal >= 0),
  tunai_masuk integer not null,
  pengeluaran_tunai integer not null,
  seharusnya integer not null,
  dihitung integer not null check (dihitung >= 0),
  selisih integer generated always as (dihitung - seharusnya) stored,
  catatan text not null default '',
  dibuat_oleh uuid references public.profil(id) on delete set null,
  dibuat_pada timestamptz not null default now()
);
create index tutup_kasir_tanggal_idx on public.tutup_kasir (tanggal);
create index tutup_kasir_dibuat_oleh_idx on public.tutup_kasir (dibuat_oleh);

alter table public.tutup_kasir enable row level security;
grant select on public.tutup_kasir to authenticated;

create policy "pemilik semua, karyawan miliknya" on public.tutup_kasir
  for select to authenticated
  using ((select private.is_pemilik()) or ((select private.is_staf()) and dibuat_oleh = (select auth.uid())));

-- Rekap uang masuk per metode bayar dan penerima pada satu tanggal (WIB).
-- Pemilik melihat semua; karyawan hanya yang ia terima sendiri.
create or replace function public.rekap_kasir(p_tanggal date)
returns table (metode public.metode_bayar, penerima uuid, nama text, jumlah_nota bigint, total bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_staf() then
    raise exception 'Akun tidak aktif';
  end if;
  return query
  select coalesce(n.metode_bayar, 'tunai'::public.metode_bayar), n.dibayar_oleh, coalesce(p.nama, '-'),
         count(*), coalesce(sum(n.total), 0)::bigint
  from public.nota n
  left join public.profil p on p.id = n.dibayar_oleh
  where n.status <> 'batal'
    and n.status_bayar = 'lunas'
    and (n.dibayar_pada at time zone 'Asia/Jakarta')::date = p_tanggal
    and (private.is_pemilik() or n.dibayar_oleh = (select auth.uid()))
  group by 1, 2, 3
  order by 3, 1;
end;
$$;

-- Simpan hasil hitung uang laci. Angka sistem dihitung di server, bukan dari HP.
create or replace function public.simpan_tutup_kasir(p_tanggal date, p_modal integer, p_dihitung integer, p_catatan text)
returns public.tutup_kasir
language plpgsql
security definer
set search_path = ''
as $$
declare
  saya uuid := (select auth.uid());
  pemilik boolean := private.is_pemilik();
  v_masuk integer;
  v_keluar integer;
  hasil public.tutup_kasir;
begin
  if not private.is_staf() then
    raise exception 'Akun tidak aktif';
  end if;
  if not pemilik and p_tanggal <> (now() at time zone 'Asia/Jakarta')::date then
    raise exception 'Karyawan hanya bisa tutup kasir hari ini';
  end if;

  select coalesce(sum(n.total), 0) into v_masuk
  from public.nota n
  where n.status <> 'batal' and n.status_bayar = 'lunas'
    and coalesce(n.metode_bayar, 'tunai') = 'tunai'
    and (n.dibayar_pada at time zone 'Asia/Jakarta')::date = p_tanggal
    and (pemilik or n.dibayar_oleh = saya);

  select coalesce(sum(e.jumlah), 0) into v_keluar
  from public.pengeluaran e
  where e.metode_bayar = 'tunai' and e.tanggal = p_tanggal
    and (pemilik or e.dibuat_oleh = saya);

  insert into public.tutup_kasir (tanggal, modal_awal, tunai_masuk, pengeluaran_tunai, seharusnya, dihitung, catatan, dibuat_oleh)
  values (p_tanggal, greatest(coalesce(p_modal, 0), 0), v_masuk, v_keluar,
          greatest(coalesce(p_modal, 0), 0) + v_masuk - v_keluar, p_dihitung, coalesce(p_catatan, ''), saya)
  returning * into hasil;
  return hasil;
end;
$$;

-- Laba per hari (khusus pemilik): uang masuk dari nota lunas menurut tanggal bayar, dikurangi pengeluaran.
create or replace function public.laporan_laba(p_dari date, p_sampai date)
returns table (tanggal date, masuk bigint, keluar bigint)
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
  with m as (
    select (n.dibayar_pada at time zone 'Asia/Jakarta')::date as t, sum(n.total)::bigint as v
    from public.nota n
    where n.status <> 'batal' and n.status_bayar = 'lunas'
      and (n.dibayar_pada at time zone 'Asia/Jakarta')::date between p_dari and p_sampai
    group by 1
  ), k as (
    select e.tanggal as t, sum(e.jumlah)::bigint as v
    from public.pengeluaran e
    where e.tanggal between p_dari and p_sampai
    group by 1
  )
  select coalesce(m.t, k.t), coalesce(m.v, 0), coalesce(k.v, 0)
  from m full join k on k.t = m.t
  order by 1;
end;
$$;

revoke execute on function public.rekap_kasir(date), public.simpan_tutup_kasir(date, integer, integer, text), public.laporan_laba(date, date) from public, anon;
grant execute on function public.rekap_kasir(date), public.simpan_tutup_kasir(date, integer, integer, text), public.laporan_laba(date, date) to authenticated;
