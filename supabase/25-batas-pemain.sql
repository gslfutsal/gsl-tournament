-- GSL Tournament: batas maksimal pemain dan official diatur per kompetisi. Jalankan SATU KALI (aman diulang).
alter table public.competitions
  add column if not exists max_players int not null default 15 check (max_players between 10 and 30),
  add column if not exists max_officials int not null default 3 check (max_officials between 0 and 10);

-- Nama berkas foto dan kartu boleh sampai nomor 30
create or replace function private.boleh_unggah(nama text) returns boolean
language sql stable security definer set search_path = '' as $$
  select nama ~ '^[0-9a-f-]{36}/(logo|bukti|foto-([1-9]|[12][0-9]|30)|kartu-([1-9]|[12][0-9]|30))\.jpg$'
    and exists (select 1 from public.registrations where id::text = split_part(nama, '/', 1)
      and status = 'draf' and created_at > now() - interval '2 hours');
$$;

-- Ganti angka tetap 15 dan 3 di fungsi pendaftaran dan ubah data dengan pengaturan kompetisi
do $$
declare f regprocedure; isi text;
begin
  foreach f in array array['public.kirim_pendaftaran(uuid,jsonb)'::regprocedure, 'public.ubah_tim_admin(uuid,jsonb)'::regprocedure] loop
    isi := pg_get_functiondef(f);
    isi := replace(isi,
      'if n not between 10 and 15 then raise exception ''Jumlah pemain harus 10 sampai 15.''; end if;',
      'if n not between 10 and (select max_players from public.competitions where id = r.competition_id) then raise exception ''Jumlah pemain harus 10 sampai %.'', (select max_players from public.competitions where id = r.competition_id); end if;');
    isi := replace(isi,
      'if jsonb_array_length(data -> ''officials'') > 3 then raise exception ''Official maksimal 3 orang.''; end if;',
      'if jsonb_array_length(data -> ''officials'') > (select max_officials from public.competitions where id = r.competition_id) then raise exception ''Official maksimal % orang.'', (select max_officials from public.competitions where id = r.competition_id); end if;');
    if position('max_players' in isi) = 0 or position('max_officials' in isi) = 0 then
      raise exception 'Fungsi % tidak bisa diperbarui. Kirim pesan ini ke pembuat web.', f;
    end if;
    execute isi;
  end loop;
end $$;
