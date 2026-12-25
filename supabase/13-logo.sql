-- GSL Tournament: logo GSL diunggah lewat admin. Jalankan SATU KALI setelah 12-fase10.sql.

create table public.site_settings (
  id int primary key check (id = 1),
  logo_path text check (logo_path like 'situs/%')
);
insert into public.site_settings (id) values (1);
alter table public.site_settings enable row level security;
revoke all on public.site_settings from anon, authenticated;
grant select on public.site_settings to anon, authenticated;
grant update on public.site_settings to authenticated;
create policy "publik lihat pengaturan" on public.site_settings for select to anon, authenticated using (true);
create policy "super admin ubah pengaturan" on public.site_settings for update to authenticated
  using (private.is_super_admin()) with check (private.is_super_admin());

create trigger audit_pengaturan after update on public.site_settings for each row execute function private.audit();
