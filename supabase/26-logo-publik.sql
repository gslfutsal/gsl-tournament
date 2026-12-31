-- GSL Tournament: logo tim tampil di jadwal publik. Jalankan SATU KALI (aman diulang).
-- Yang dibuka HANYA berkas logo milik tim yang disetujui pada kompetisi yang dipublikasikan.
-- Foto pemain, kartu identitas, dan bukti transfer tetap tertutup.
create or replace function private.logo_publik(nama text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.registrations r join public.competitions c on c.id = r.competition_id
    where r.id::text = split_part(nama, '/', 1) and r.status = 'disetujui' and c.is_published
      and nama = coalesce(r.logo_file, r.id::text || '/logo.jpg'));
$$;
grant execute on function private.logo_publik(text) to anon, authenticated;

create or replace function public.logo_tim(reg uuid) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce(r.logo_file, r.id::text || '/logo.jpg')
  from public.registrations r join public.competitions c on c.id = r.competition_id
  where r.id = reg and r.status = 'disetujui' and c.is_published;
$$;
grant execute on function public.logo_tim(uuid) to anon, authenticated;

drop policy if exists "publik lihat logo tim" on storage.objects;
create policy "publik lihat logo tim" on storage.objects for select to anon, authenticated
  using (bucket_id = 'pendaftaran' and private.logo_publik(objects.name));
