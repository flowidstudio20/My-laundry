-- Mecca Laundry: skema awal (tabel, tipe, indeks)

create schema if not exists private;

-- Tipe -------------------------------------------------------------------

create type public.peran as enum ('pemilik', 'karyawan');
create type public.status_nota as enum ('diterima', 'dicuci', 'disetrika', 'siap', 'selesai', 'batal');
create type public.status_bayar as enum ('belum', 'lunas');
create type public.metode_bayar as enum ('tunai', 'transfer', 'qris');
create type public.satuan_layanan as enum ('kg', 'pcs', 'm2');
create type public.kategori_layanan as enum ('kiloan', 'satuan', 'tambahan');
create type public.status_pesanan as enum ('baru', 'diproses', 'jadi_nota', 'batal');

-- Akun yang bisa login (pemilik / karyawan) ------------------------------

create table public.profil (
  id uuid primary key references auth.users (id) on delete cascade,
  nama text not null default '' check (char_length(nama) <= 80),
  peran public.peran not null default 'karyawan',
  aktif boolean not null default false,
  dibuat_pada timestamptz not null default now()
);
comment on table public.profil is 'Akun admin. Akun baru otomatis nonaktif sampai diaktifkan pemilik.';

-- Pengaturan toko (satu baris) -------------------------------------------

create table public.pengaturan (
  id smallint primary key default 1 check (id = 1),
  nama_toko text not null,
  tagline text not null default '',
  alamat text not null default '',
  no_wa text not null default '',
  link_maps text not null default '',
  link_ulasan text not null default '',
  lat double precision,
  lng double precision,
  -- {"senin": {"buka": "07:00", "tutup": "21:30"}, ..., "minggu": null}
  jam_buka jsonb not null default '{}'::jsonb,
  qris_path text,
  target_stempel smallint not null default 10 check (target_stempel between 1 and 100),
  hadiah_stempel text not null default '',
  gratis_antar_km numeric(4, 1) not null default 0,
  ongkir_per_km integer not null default 0 check (ongkir_per_km >= 0),
  template_wa jsonb not null default '{}'::jsonb,
  diperbarui_pada timestamptz not null default now()
);

-- Layanan & harga --------------------------------------------------------

create table public.layanan (
  id bigint generated always as identity primary key,
  nama text not null check (char_length(nama) between 1 and 80),
  deskripsi text not null default '' check (char_length(deskripsi) <= 300),
  kategori public.kategori_layanan not null default 'kiloan',
  satuan public.satuan_layanan not null default 'kg',
  harga integer not null check (harga >= 0),
  lama_hari smallint not null default 2 check (lama_hari between 0 and 30),
  aktif boolean not null default true,
  urutan smallint not null default 0,
  dibuat_pada timestamptz not null default now()
);

-- Pelanggan --------------------------------------------------------------

create table public.pelanggan (
  id bigint generated always as identity primary key,
  nama text not null check (char_length(nama) between 1 and 80),
  no_wa text not null unique check (no_wa ~ '^62[0-9]{8,13}$'),
  alamat text not null default '' check (char_length(alamat) <= 300),
  lat double precision,
  lng double precision,
  catatan text not null default '' check (char_length(catatan) <= 500),
  stempel smallint not null default 0 check (stempel >= 0),
  dibuat_pada timestamptz not null default now()
);
create index pelanggan_nama_idx on public.pelanggan (lower(nama));

-- Nota -------------------------------------------------------------------

create sequence public.nota_nomor_seq;

create table public.nota (
  id bigint generated always as identity primary key,
  kode text not null unique
    default ('MCL-' || lpad(nextval('public.nota_nomor_seq')::text, 4, '0')),
  token text not null unique
    default substr(replace(gen_random_uuid()::text, '-', ''), 1, 10),
  pelanggan_id bigint not null references public.pelanggan (id) on delete restrict,
  status public.status_nota not null default 'diterima',
  status_bayar public.status_bayar not null default 'belum',
  metode_bayar public.metode_bayar,
  diskon integer not null default 0 check (diskon >= 0),
  total integer not null default 0 check (total >= 0),
  express boolean not null default false,
  antar boolean not null default false,
  jumlah_item smallint check (jumlah_item >= 0),
  rincian_item text not null default '' check (char_length(rincian_item) <= 300),
  catatan text not null default '' check (char_length(catatan) <= 500),
  rak text not null default '' check (char_length(rak) <= 20),
  estimasi_selesai date,
  pesanan_id bigint,
  dibuat_oleh uuid references public.profil (id) on delete set null,
  dibuat_pada timestamptz not null default now(),
  diperbarui_pada timestamptz not null default now(),
  selesai_pada timestamptz,
  dibayar_pada timestamptz
);
create index nota_pelanggan_id_idx on public.nota (pelanggan_id);
create index nota_dibuat_oleh_idx on public.nota (dibuat_oleh);
create index nota_status_idx on public.nota (status) where status not in ('selesai', 'batal');
create index nota_dibuat_pada_idx on public.nota (dibuat_pada desc);

create table public.nota_item (
  id bigint generated always as identity primary key,
  nota_id bigint not null references public.nota (id) on delete cascade,
  layanan_id bigint references public.layanan (id) on delete set null,
  nama_layanan text not null check (char_length(nama_layanan) between 1 and 80),
  satuan public.satuan_layanan not null,
  harga integer not null check (harga >= 0),
  jumlah numeric(8, 2) not null check (jumlah > 0),
  subtotal integer generated always as (round(harga * jumlah)::integer) stored
);
create index nota_item_nota_id_idx on public.nota_item (nota_id);
create index nota_item_layanan_id_idx on public.nota_item (layanan_id);

create table public.riwayat_status (
  id bigint generated always as identity primary key,
  nota_id bigint not null references public.nota (id) on delete cascade,
  status public.status_nota not null,
  dibuat_oleh uuid references public.profil (id) on delete set null,
  dibuat_pada timestamptz not null default now()
);
create index riwayat_status_nota_id_idx on public.riwayat_status (nota_id, dibuat_pada);
create index riwayat_status_dibuat_oleh_idx on public.riwayat_status (dibuat_oleh);

create table public.foto_nota (
  id bigint generated always as identity primary key,
  nota_id bigint not null references public.nota (id) on delete cascade,
  path text not null,
  dibuat_pada timestamptz not null default now()
);
create index foto_nota_nota_id_idx on public.foto_nota (nota_id);

-- Pesanan antar-jemput dari website --------------------------------------

create table public.pesanan (
  id bigint generated always as identity primary key,
  nama text not null check (char_length(nama) between 1 and 80),
  no_wa text not null check (no_wa ~ '^62[0-9]{8,13}$'),
  alamat text not null check (char_length(alamat) between 1 and 300),
  lat double precision,
  lng double precision,
  layanan text not null default '' check (char_length(layanan) <= 200),
  jadwal_jemput timestamptz,
  catatan text not null default '' check (char_length(catatan) <= 500),
  status public.status_pesanan not null default 'baru',
  nota_id bigint references public.nota (id) on delete set null,
  dibuat_pada timestamptz not null default now()
);
create index pesanan_status_idx on public.pesanan (status, dibuat_pada desc);
create index pesanan_nota_id_idx on public.pesanan (nota_id);

alter table public.nota
  add constraint nota_pesanan_id_fkey foreign key (pesanan_id) references public.pesanan (id) on delete set null;
create index nota_pesanan_id_idx on public.nota (pesanan_id);
