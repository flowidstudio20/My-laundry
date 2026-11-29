-- Pesanan dari pelanggan (anon) gagal karena trigger memanggil fungsi di schema private.
-- Trigger normalisasi WA dijalankan dengan hak pemilik fungsi.

create or replace function private.trg_normalisasi_wa()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.no_wa := private.normalisasi_wa(new.no_wa);
  return new;
end;
$$;

revoke execute on function private.trg_normalisasi_wa() from public, anon, authenticated;
