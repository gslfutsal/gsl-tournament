-- GSL Tournament, Fase 2. Jalankan SATU KALI di Supabase: SQL Editor > New query > Run.

create type public.app_role as enum (
  'super_admin','event_admin','registration_admin','finance_admin',
  'match_admin','score_operator','media_admin','team_manager'
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  created_at timestamptz not null default now()
);

create table public.competitions (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  sport text,
  description text,
  participant_level text,
  team_quota int check (team_quota > 0),
  duration_days int check (duration_days > 0),
  start_date date,
  end_date date,
  venue text,
  registration_fee bigint check (registration_fee >= 0),
  registration_status text,
  match_format text,
  rules text,
  main_sponsor text,
  kv_path text,
  status text not null default 'upcoming' check (status in ('upcoming','ongoing','finished')),
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions(id) on delete cascade,
  name text not null,
  team_quota int check (team_quota > 0),
  unique (competition_id, name)
);

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.app_role not null,
  competition_id uuid references public.competitions(id) on delete cascade,
  unique nulls not distinct (user_id, role, competition_id),
  check (role <> 'super_admin' or competition_id is null),
  check (role <> 'event_admin' or competition_id is not null)
);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor uuid,
  action text not null,
  table_name text not null,
  row_id text,
  created_at timestamptz not null default now()
);

-- Fungsi bantu di skema tertutup (tidak bisa dipanggil lewat API)
create schema private;
grant usage on schema private to anon, authenticated;

create function private.is_super_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.user_roles
    where user_id = (select auth.uid()) and role = 'super_admin');
$$;

create function private.is_staff_of(comp uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.user_roles
    where user_id = (select auth.uid()) and role <> 'team_manager'
      and (competition_id is null or competition_id = comp));
$$;

create function private.manages(comp uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_super_admin() or exists (select 1 from public.user_roles
    where user_id = (select auth.uid()) and role = 'event_admin' and competition_id = comp);
$$;

-- Profil dibuat otomatis saat akun baru dibuat
create function private.new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.new_user();
insert into public.profiles (id) select id from auth.users on conflict do nothing;

-- Catatan aktivitas (audit log)
create function private.audit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.audit_logs (actor, action, table_name, row_id)
  values (auth.uid(), tg_op, tg_table_name,
          case when tg_op = 'DELETE' then old.id::text else new.id::text end);
  return null;
end $$;
create trigger audit_competitions after insert or update or delete on public.competitions
  for each row execute function private.audit();
create trigger audit_categories after insert or update or delete on public.categories
  for each row execute function private.audit();
create trigger audit_user_roles after insert or update or delete on public.user_roles
  for each row execute function private.audit();

-- Row Level Security
alter table public.profiles enable row level security;
alter table public.competitions enable row level security;
alter table public.categories enable row level security;
alter table public.user_roles enable row level security;
alter table public.audit_logs enable row level security;

revoke all on public.profiles, public.competitions, public.categories,
  public.user_roles, public.audit_logs from anon, authenticated;
grant select on public.competitions, public.categories to anon;
grant select on public.profiles, public.competitions, public.categories,
  public.user_roles, public.audit_logs to authenticated;
grant update (full_name) on public.profiles to authenticated;
grant insert, update, delete on public.competitions, public.categories, public.user_roles to authenticated;

create policy "profil sendiri atau super admin" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or private.is_super_admin());
create policy "ubah profil sendiri" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "publik lihat yang terbit" on public.competitions for select to anon, authenticated
  using (is_published);
create policy "staf lihat draf" on public.competitions for select to authenticated
  using (private.is_staff_of(id));
create policy "super admin tambah" on public.competitions for insert to authenticated
  with check (private.is_super_admin());
create policy "pengelola ubah" on public.competitions for update to authenticated
  using (private.manages(id)) with check (private.manages(id));
create policy "super admin hapus" on public.competitions for delete to authenticated
  using (private.is_super_admin());

create policy "lihat kategori" on public.categories for select to anon, authenticated
  using (exists (select 1 from public.competitions c where c.id = competition_id));
create policy "pengelola tambah kategori" on public.categories for insert to authenticated
  with check (private.manages(competition_id));
create policy "pengelola ubah kategori" on public.categories for update to authenticated
  using (private.manages(competition_id)) with check (private.manages(competition_id));
create policy "pengelola hapus kategori" on public.categories for delete to authenticated
  using (private.manages(competition_id));

create policy "lihat peran sendiri" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or private.is_super_admin());
create policy "super admin atur peran" on public.user_roles for all to authenticated
  using (private.is_super_admin()) with check (private.is_super_admin());

create policy "super admin baca audit" on public.audit_logs for select to authenticated
  using (private.is_super_admin());

-- Turnamen pertama (tanggal, venue, biaya sengaja dikosongkan)
insert into public.competitions (slug, name, sport, participant_level, team_quota, duration_days, is_published)
values ('gsl-student-futsal-championship', 'GSL Student Futsal Championship', 'Futsal', 'SMA/SMK sederajat', 32, 2, true);
