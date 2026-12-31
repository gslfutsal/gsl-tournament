-- GSL Tournament: admin bisa mengatur ukuran logo tim. Jalankan SATU KALI (aman diulang).
create or replace function public.ganti_logo_tim(reg uuid, path text) returns void
language plpgsql security definer set search_path = '' as $$
declare nama text;
begin
  if not coalesce(private.boleh_kelola(reg), false) then raise exception 'Tidak punya akses.'; end if;
  if path is null or not private.berkas_sah(reg, path, 'logo') then raise exception 'Logo belum terunggah.'; end if;
  update public.registrations set logo_file = path, changed_at = now() where id = reg returning team into nama;
  insert into public.audit_logs (actor, action, table_name, row_id, details)
  values (auth.uid(), 'UPDATE', 'registrations', reg::text, jsonb_build_object('name', nama || ' (logo diatur admin)'));
end $$;

revoke execute on function public.ganti_logo_tim(uuid, text) from public, anon;
grant execute on function public.ganti_logo_tim(uuid, text) to authenticated;
