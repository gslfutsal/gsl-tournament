-- GSL Tournament: dokumen pemain mengikuti jenis peserta. Jalankan SATU KALI setelah 15-ubah-oleh-admin.sql.
alter table public.competitions add column identity_doc text not null default 'kartu_pelajar'
  check (identity_doc in ('kartu_pelajar', 'ktp'));

-- Pesan kesalahan dibuat umum supaya cocok untuk kartu pelajar maupun KTP
do $$
declare f regprocedure;
begin
  foreach f in array array['public.kirim_pendaftaran(uuid,jsonb)'::regprocedure, 'public.ubah_tim_admin(uuid,jsonb)'::regprocedure] loop
    execute replace(pg_get_functiondef(f), 'kartu pelajar', 'kartu identitas');
  end loop;
end $$;
