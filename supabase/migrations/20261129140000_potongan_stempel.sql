-- Hadiah stempel berupa potongan harga yang ditukar langsung di nota.

alter table public.pengaturan
  add column nilai_hadiah integer not null default 10000 check (nilai_hadiah >= 0);
update public.pengaturan set hadiah_stempel = 'Potongan Rp10.000' where id = 1;

alter table public.nota
  add column potongan_stempel integer not null default 0 check (potongan_stempel >= 0);

-- Nota: hitung total, cap waktu, batasan karyawan, tukar stempel.
create or replace function private.trg_nota_sebelum()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  dibatasi boolean := (select auth.uid()) is not null and not private.is_pemilik();
  v_target integer;
  v_nilai integer;
  v_stempel integer;
begin
  if tg_op = 'INSERT' then
    if dibatasi and new.diskon <> 0 then
      raise exception 'Hanya pemilik yang bisa memberi diskon';
    end if;
    if dibatasi and new.status = 'batal' then
      raise exception 'Hanya pemilik yang bisa membatalkan nota';
    end if;
    if new.potongan_stempel > 0 then
      select target_stempel, nilai_hadiah into v_target, v_nilai from public.pengaturan where id = 1;
      select stempel into v_stempel from public.pelanggan where id = new.pelanggan_id;
      if coalesce(v_stempel, 0) < v_target then
        raise exception 'Stempel pelanggan belum cukup untuk ditukar';
      end if;
      new.potongan_stempel := v_nilai;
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
    new.potongan_stempel := old.potongan_stempel;
    new.total := greatest(
      coalesce((select sum(i.subtotal) from public.nota_item i where i.nota_id = new.id), 0)
        - new.diskon - new.potongan_stempel,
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
    new.dibayar_pada := old.dibayar_pada;
    new.dibayar_oleh := old.dibayar_oleh;
  else
    new.dibayar_pada := null;
    new.dibayar_oleh := null;
  end if;
  return new;
end;
$$;

-- Riwayat status, stempel bertambah saat diambil, stempel dipakai/dikembalikan saat tukar/batal.
create or replace function private.trg_nota_sesudah()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_target integer := (select target_stempel from public.pengaturan where id = 1);
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.riwayat_status (nota_id, status, dibuat_oleh)
    values (new.id, new.status, (select auth.uid()));
  end if;

  if tg_op = 'INSERT' and new.potongan_stempel > 0 then
    update public.pelanggan set stempel = greatest(stempel - v_target, 0) where id = new.pelanggan_id;
  end if;

  if tg_op = 'UPDATE' and new.potongan_stempel > 0 and new.status = 'batal' and old.status <> 'batal' then
    update public.pelanggan set stempel = stempel + v_target where id = new.pelanggan_id;
  end if;

  if new.status = 'selesai' and (tg_op = 'INSERT' or old.status <> 'selesai') then
    update public.pelanggan set stempel = stempel + 1 where id = new.pelanggan_id;
  end if;
  return null;
end;
$$;

-- buat_nota: tambah pilihan tukar stempel.
create or replace function public.buat_nota(p_nota jsonb, p_item jsonb)
returns bigint
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id bigint;
  v_item jsonb;
begin
  if jsonb_typeof(p_item) <> 'array' or jsonb_array_length(p_item) = 0 then
    raise exception 'Nota harus punya minimal satu layanan';
  end if;

  insert into public.nota (
    pelanggan_id, express, antar, catatan, rak, estimasi_selesai,
    status_bayar, metode_bayar, diskon, jumlah_item, rincian_item, pesanan_id, potongan_stempel
  ) values (
    (p_nota ->> 'pelanggan_id')::bigint,
    coalesce((p_nota ->> 'express')::boolean, false),
    coalesce((p_nota ->> 'antar')::boolean, false),
    coalesce(p_nota ->> 'catatan', ''),
    coalesce(p_nota ->> 'rak', ''),
    (p_nota ->> 'estimasi_selesai')::timestamptz,
    coalesce((p_nota ->> 'status_bayar')::public.status_bayar, 'belum'),
    (p_nota ->> 'metode_bayar')::public.metode_bayar,
    coalesce((p_nota ->> 'diskon')::int, 0),
    (p_nota ->> 'jumlah_item')::int,
    coalesce(p_nota ->> 'rincian_item', ''),
    (p_nota ->> 'pesanan_id')::bigint,
    case when coalesce((p_nota ->> 'tukar_stempel')::boolean, false) then 1 else 0 end
  )
  returning id into v_id;

  for v_item in select * from jsonb_array_elements(p_item) loop
    insert into public.nota_item (nota_id, layanan_id, nama_layanan, satuan, harga, jumlah)
    values (
      v_id,
      (v_item ->> 'layanan_id')::bigint,
      coalesce(v_item ->> 'nama_layanan', ''),
      coalesce((v_item ->> 'satuan')::public.satuan_layanan, 'kg'),
      coalesce((v_item ->> 'harga')::int, 0),
      (v_item ->> 'jumlah')::numeric
    );
  end loop;

  if p_nota ? 'pesanan_id' and p_nota ->> 'pesanan_id' is not null then
    update public.pesanan
    set status = 'jadi_nota', nota_id = v_id
    where id = (p_nota ->> 'pesanan_id')::bigint;
  end if;

  return v_id;
end;
$$;

-- cek_nota: tampilkan potongan stempel ke pelanggan.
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
    'potongan_stempel', n.potongan_stempel,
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
