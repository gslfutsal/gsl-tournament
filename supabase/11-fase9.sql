-- GSL Tournament, Fase 9: sponsor, berita, dokumentasi. Jalankan SATU KALI setelah 10-fase8.sql.

create table public.sponsors (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 2 and 80),
  url text check (url ~ '^https?://' and length(url) <= 300),
  logo_path text not null check (logo_path like 'situs/%'),
  sort int not null default 0,
  created_at timestamptz not null default now()
);
create table public.news (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(title) between 3 and 150),
  body text not null check (length(body) between 1 and 20000),
  cover_path text check (cover_path like 'situs/%'),
  is_published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now()
);
create table public.gallery (
  id uuid primary key default gen_random_uuid(),
  image_path text not null check (image_path like 'situs/%'),
  caption text check (length(caption) <= 150),
  created_at timestamptz not null default now()
);

-- Hanya Super Admin dan Media Admin (peran umum) yang boleh mengubah
create function private.media() returns boolean
language sql stable security definer set search_path = '' as $$
  select private.punya_peran(null, array['super_admin','media_admin']);
$$;

alter table public.sponsors enable row level security;
alter table public.news enable row level security;
alter table public.gallery enable row level security;
revoke all on public.sponsors, public.news, public.gallery from anon, authenticated;
grant select on public.sponsors, public.news, public.gallery to anon, authenticated;
grant insert, update, delete on public.sponsors, public.news, public.gallery to authenticated;

create policy "publik lihat sponsor" on public.sponsors for select to anon, authenticated using (true);
create policy "publik lihat galeri" on public.gallery for select to anon, authenticated using (true);
create policy "publik lihat berita terbit" on public.news for select to anon, authenticated using (is_published);
create policy "media lihat draf" on public.news for select to authenticated using (private.media());
create policy "media kelola sponsor" on public.sponsors for all to authenticated using (private.media()) with check (private.media());
create policy "media kelola berita" on public.news for all to authenticated using (private.media()) with check (private.media());
create policy "media kelola galeri" on public.gallery for all to authenticated using (private.media()) with check (private.media());

create trigger audit_sponsor after insert or update or delete on public.sponsors for each row execute function private.audit();
create trigger audit_berita after insert or update or delete on public.news for each row execute function private.audit();
create trigger audit_galeri after insert or delete on public.gallery for each row execute function private.audit();

-- Gambar situs disimpan di bucket "media", folder situs/
create policy "media lihat gambar situs" on storage.objects for select to authenticated
  using (bucket_id = 'media' and (storage.foldername(objects.name))[1] = 'situs' and private.media());
create policy "media unggah gambar situs" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(objects.name))[1] = 'situs' and private.media());
create policy "media hapus gambar situs" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (storage.foldername(objects.name))[1] = 'situs' and private.media());
