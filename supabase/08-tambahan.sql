-- GSL Tournament: unduh Excel dan hapus foto otomatis. Jalankan SATU KALI setelah 07-fase6.sql.

alter table public.competitions add column photos_deleted_at timestamptz;

create function public.catat_ekspor() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.user_roles where user_id = auth.uid()
      and role::text in ('super_admin','registration_admin','event_admin')) then
    raise exception 'Tidak punya akses.';
  end if;
  insert into public.audit_logs (actor, action, table_name, details)
  values (auth.uid(), 'EKSPOR', 'registrations', jsonb_build_object('name', 'Unduh Excel data pendaftar'));
end $$;
revoke execute on function public.catat_ekspor() from public, anon;
grant execute on function public.catat_ekspor() to authenticated;
