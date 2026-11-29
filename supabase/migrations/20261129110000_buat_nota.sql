-- Membuat nota beserta itemnya dalam satu transaksi.
-- security invoker: RLS dan trigger batasan karyawan tetap berlaku.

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
    status_bayar, metode_bayar, diskon, jumlah_item, rincian_item, pesanan_id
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
    (p_nota ->> 'pesanan_id')::bigint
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

revoke execute on function public.buat_nota(jsonb, jsonb) from public, anon;
grant execute on function public.buat_nota(jsonb, jsonb) to authenticated;
