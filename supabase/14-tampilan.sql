-- GSL Tournament: nomor WhatsApp admin dan foto suasana beranda.
-- Jalankan SATU KALI setelah 13-logo.sql.

alter table public.site_settings add column wa_admin text check (wa_admin ~ '^62[0-9]{8,13}$');

create table public.hero_slides (
  id uuid primary key default gen_random_uuid(),
  image_path text not null check (image_path like 'situs/%'),
  created_at timestamptz not null default now()
);
alter table public.hero_slides enable row level security;
revoke all on public.hero_slides from anon, authenticated;
grant select on public.hero_slides to anon, authenticated;
grant insert, delete on public.hero_slides to authenticated;
create policy "publik lihat foto beranda" on public.hero_slides for select to anon, authenticated using (true);
create policy "media kelola foto beranda" on public.hero_slides for all to authenticated
  using (private.media()) with check (private.media());
create trigger audit_foto_beranda after insert or delete on public.hero_slides for each row execute function private.audit();
