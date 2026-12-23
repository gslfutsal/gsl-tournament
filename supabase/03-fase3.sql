-- GSL Tournament, Fase 3. Jalankan SATU KALI di Supabase SQL Editor (setelah 01 dan 02).

-- Email ditampilkan di dashboard (hanya terlihat oleh pemiliknya dan Super Admin)
alter table public.profiles add column email text;
update public.profiles p set email = u.email from auth.users u where u.id = p.id;

create or replace function private.new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, new.raw_user_meta_data ->> 'full_name', new.email);
  return new;
end $$;

create function private.sync_email() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set email = new.email where id = new.id;
  return new;
end $$;
create trigger on_auth_email_changed after update of email on auth.users
  for each row execute function private.sync_email();

-- Audit log menyimpan isi data yang berubah
alter table public.audit_logs add column details jsonb;

create or replace function private.audit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare baris jsonb;
begin
  if tg_op = 'DELETE' then baris := to_jsonb(old); else baris := to_jsonb(new); end if;
  insert into public.audit_logs (actor, action, table_name, row_id, details)
  values (auth.uid(), tg_op, tg_table_name, baris ->> 'id', baris);
  return null;
end $$;

-- Super Admin terakhir tidak boleh hilang
create function private.jaga_super_admin() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.role = 'super_admin' then
    perform pg_advisory_xact_lock(7001);
    if not exists (select 1 from public.user_roles where role = 'super_admin' and id <> old.id) then
      raise exception 'Super Admin terakhir tidak boleh dihapus';
    end if;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;
create trigger jaga_super_admin before update or delete on public.user_roles
  for each row execute function private.jaga_super_admin();
