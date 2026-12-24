-- GSL Tournament, Fase 4. Jalankan SATU KALI di Supabase SQL Editor (setelah 01, 02, 03).

alter table public.competitions add column logo_path text;
alter table public.competitions add constraint tanggal_urut
  check (start_date is null or end_date is null or end_date >= start_date);

-- Tempat menyimpan KV dan logo (publik, gambar saja, maksimal 3 MB)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 3145728, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

-- Nama file: <id kompetisi>/<nama>. Hanya pengelola kompetisi itu yang boleh mengubah.
create policy "pengelola lihat media" on storage.objects for select to authenticated
  using (bucket_id = 'media' and exists (select 1 from public.competitions c
    where c.id::text = (storage.foldername(objects.name))[1] and private.manages(c.id)));
create policy "pengelola unggah media" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and exists (select 1 from public.competitions c
    where c.id::text = (storage.foldername(objects.name))[1] and private.manages(c.id)));
create policy "pengelola hapus media" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and exists (select 1 from public.competitions c
    where c.id::text = (storage.foldername(objects.name))[1] and private.manages(c.id)));
