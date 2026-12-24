-- GSL Tournament, Fase 5: pendaftaran tim. Jalankan SATU KALI setelah 05-dokumen.sql.

create table public.registrations (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions(id) on delete cascade,
  category_id uuid references public.categories(id),
  reg_no text unique,
  school text, team text,
  manager_name text, manager_wa text, manager_email text,
  fee bigint,
  status text not null default 'draf' check (status in ('draf','menunggu','disetujui','ditolak')),
  payment_status text not null default 'menunggu' check (payment_status in ('menunggu','lunas','ditolak','gratis')),
  admin_note text,
  created_at timestamptz not null default now(),
  submitted_at timestamptz
);
create table public.players (
  id uuid primary key default gen_random_uuid(),
  registration_id uuid not null references public.registrations(id) on delete cascade,
  idx int not null,
  name text not null, birth_place text not null, birth_date date not null,
  position text not null check (position in ('Kiper','Pemain')),
  number int not null check (number between 1 and 99),
  unique (registration_id, number), unique (registration_id, idx)
);
create table public.officials (
  id uuid primary key default gen_random_uuid(),
  registration_id uuid not null references public.registrations(id) on delete cascade,
  name text not null, role text not null, wa text not null
);
create table public.bank_accounts (
  id uuid primary key default gen_random_uuid(),
  bank_name text not null, account_number text not null check (account_number ~ '^[0-9]{5,20}$'),
  account_holder text not null
);
create table private.batas (kunci text not null, waktu timestamptz not null default now());
create index on private.batas (kunci, waktu);

-- Hak akses
create function private.punya_peran(comp uuid, daftar text[]) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.user_roles
    where user_id = (select auth.uid()) and role::text = any(daftar)
      and (competition_id is null or competition_id = comp));
$$;

alter table public.registrations enable row level security;
alter table public.players enable row level security;
alter table public.officials enable row level security;
alter table public.bank_accounts enable row level security;
revoke all on public.registrations, public.players, public.officials, public.bank_accounts from anon, authenticated;
grant select on public.registrations, public.players, public.officials to authenticated;
grant delete on public.registrations to authenticated;
grant select on public.bank_accounts to anon, authenticated;
grant insert, delete on public.bank_accounts to authenticated;

create policy "petugas lihat pendaftaran" on public.registrations for select to authenticated
  using (private.punya_peran(competition_id, array['super_admin','registration_admin','event_admin','finance_admin']));
create policy "super admin hapus pendaftaran" on public.registrations for delete to authenticated
  using (private.is_super_admin());
create policy "petugas lihat pemain" on public.players for select to authenticated
  using (exists (select 1 from public.registrations r where r.id = registration_id
    and private.punya_peran(r.competition_id, array['super_admin','registration_admin','event_admin'])));
create policy "petugas lihat official" on public.officials for select to authenticated
  using (exists (select 1 from public.registrations r where r.id = registration_id
    and private.punya_peran(r.competition_id, array['super_admin','registration_admin','event_admin'])));
create policy "rekening publik" on public.bank_accounts for select to anon, authenticated using (true);
create policy "tambah rekening" on public.bank_accounts for insert to authenticated
  with check (private.punya_peran(null, array['super_admin','finance_admin']));
create policy "hapus rekening" on public.bank_accounts for delete to authenticated
  using (private.punya_peran(null, array['super_admin','finance_admin']));
create trigger audit_rekening after insert or delete on public.bank_accounts
  for each row execute function private.audit();

-- Kompetisi yang sudah punya pendaftar tidak boleh dihapus
create function private.jaga_kompetisi() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.registrations where competition_id = old.id and status <> 'draf') then
    raise exception 'Kompetisi ini sudah punya pendaftar';
  end if;
  return old;
end $$;
create trigger jaga_kompetisi before delete on public.competitions
  for each row execute function private.jaga_kompetisi();

-- Pembatasan jumlah permintaan
create function private.batasi(nama text, maks int) returns void
language plpgsql security definer set search_path = '' as $$
declare h json := nullif(current_setting('request.headers', true), '')::json; k text;
begin
  k := nama || ':' || md5(coalesce(h ->> 'cf-connecting-ip', split_part(h ->> 'x-forwarded-for', ',', 1), 'lokal'));
  perform pg_advisory_xact_lock(hashtext(k));
  delete from private.batas where waktu < now() - interval '1 day';
  if (select count(*) from private.batas where kunci = k and waktu > now() - interval '1 hour') >= maks then
    raise exception 'Terlalu banyak percobaan. Coba lagi dalam satu jam.';
  end if;
  insert into private.batas (kunci) values (k);
end $$;

create function private.wa(t text) returns text language sql immutable set search_path = '' as $$
  select regexp_replace(regexp_replace(coalesce(t,''), '[^0-9]', '', 'g'), '^0', '62');
$$;

-- NULL berarti pendaftaran terbuka; selain itu alasannya
create function public.alasan_tutup(comp uuid) returns text
language plpgsql stable security definer set search_path = '' as $$
declare c public.competitions;
begin
  select * into c from public.competitions where id = comp and is_published;
  if c.id is null then return 'Kompetisi tidak ditemukan.'; end if;
  if c.registration_status is distinct from 'Dibuka' or c.status = 'finished' then return 'Pendaftaran belum dibuka.'; end if;
  if c.registration_fee is null then return 'Biaya pendaftaran belum diumumkan.'; end if;
  if c.registration_fee > 0 and not exists (select 1 from public.bank_accounts) then return 'Rekening pembayaran belum tersedia.'; end if;
  if (select count(*) from public.registrations where competition_id = comp and status in ('menunggu','disetujui')) >= c.team_quota then
    return 'Kuota tim sudah penuh.';
  end if;
  return null;
end $$;

create function public.mulai_pendaftaran(comp uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare alasan text := public.alasan_tutup(comp); baru uuid;
begin
  if alasan is not null then raise exception '%', alasan; end if;
  perform private.batasi('daftar', 10);
  if (select count(*) from public.registrations where status = 'draf' and created_at > now() - interval '1 hour') >= 150 then
    raise exception 'Server sedang ramai. Coba lagi nanti.';
  end if;
  insert into public.registrations (competition_id) values (comp) returning id into baru;
  return baru;
end $$;

-- Unggah hanya ke folder draf yang masih baru, dengan nama file yang sudah ditentukan
create function private.boleh_unggah(nama text) returns boolean
language sql stable security definer set search_path = '' as $$
  select nama ~ '^[0-9a-f-]{36}/(logo|bukti|foto-([1-9]|1[0-5])|kartu-([1-9]|1[0-5]))\.jpg$'
    and exists (select 1 from public.registrations where id::text = split_part(nama, '/', 1)
      and status = 'draf' and created_at > now() - interval '2 hours');
$$;

create function public.kirim_pendaftaran(reg uuid, data jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare
  r public.registrations; c public.competitions; alasan text; p jsonb; o jsonb;
  kat uuid; nomor text; n int; i int := 0; wajib text[];
begin
  select * into r from public.registrations where id = reg and status = 'draf'
    and created_at > now() - interval '2 hours' for update;
  if r.id is null then raise exception 'Sesi pendaftaran berakhir. Muat ulang halaman.'; end if;
  perform pg_advisory_xact_lock(hashtext(r.competition_id::text));
  alasan := public.alasan_tutup(r.competition_id);
  if alasan is not null then raise exception '%', alasan; end if;
  select * into c from public.competitions where id = r.competition_id;

  if coalesce(data ->> 'setuju', '') <> 'true' then raise exception 'Pernyataan persetujuan wajib dicentang.'; end if;
  if coalesce(length(trim(data ->> 'school')), 0) not between 3 and 120
    or coalesce(length(trim(data ->> 'team')), 0) not between 2 and 80
    or coalesce(length(trim(data ->> 'manager_name')), 0) not between 3 and 100
    or private.wa(data ->> 'manager_wa') !~ '^62[0-9]{8,13}$'
    or coalesce(data ->> 'manager_email', '') !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
    or length(data ->> 'manager_email') > 254 then
    raise exception 'Data tim atau manajer belum benar.';
  end if;

  if exists (select 1 from public.categories where competition_id = c.id) then
    select id into kat from public.categories where competition_id = c.id and id::text = data ->> 'category';
    if kat is null then raise exception 'Pilih kategori.'; end if;
    if (select count(*) from public.registrations where category_id = kat and status in ('menunggu','disetujui'))
       >= (select team_quota from public.categories where id = kat) then
      raise exception 'Kuota kategori sudah penuh.';
    end if;
  end if;

  if exists (select 1 from public.registrations where competition_id = c.id and status in ('menunggu','disetujui')
      and lower(school) = lower(trim(data ->> 'school')) and lower(team) = lower(trim(data ->> 'team'))) then
    raise exception 'Tim ini sudah terdaftar.';
  end if;

  if jsonb_typeof(data -> 'players') is distinct from 'array' or jsonb_typeof(data -> 'officials') is distinct from 'array' then
    raise exception 'Data pemain tidak lengkap.';
  end if;
  n := jsonb_array_length(data -> 'players');
  if n not between 10 and 15 then raise exception 'Jumlah pemain harus 10 sampai 15.'; end if;
  if (select count(*) from jsonb_array_elements(data -> 'players') x where x ->> 'position' = 'Kiper') <> 2 then
    raise exception 'Harus ada tepat 2 kiper.';
  end if;
  if jsonb_array_length(data -> 'officials') > 3 then raise exception 'Official maksimal 3 orang.'; end if;
  if (select count(distinct x ->> 'number') from jsonb_array_elements(data -> 'players') x) <> n then
    raise exception 'Nomor punggung tidak boleh sama.';
  end if;

  wajib := array['logo'];
  if c.registration_fee > 0 then wajib := wajib || 'bukti'::text; end if;
  for p in select * from jsonb_array_elements(data -> 'players') loop
    i := i + 1;
    if coalesce(length(trim(p ->> 'name')), 0) not between 2 and 100
      or coalesce(length(trim(p ->> 'birth_place')), 0) not between 2 and 80
      or coalesce(p ->> 'birth_date', '') !~ '^\d{4}-\d{2}-\d{2}$'
      or coalesce(p ->> 'number', '') !~ '^[1-9][0-9]?$' then
      raise exception 'Data pemain ke-% belum lengkap.', i;
    end if;
    if (p ->> 'birth_date')::date not between date '1990-01-01' and current_date then
      raise exception 'Tanggal lahir pemain ke-% tidak wajar.', i;
    end if;
    insert into public.players (registration_id, idx, name, birth_place, birth_date, position, number)
    values (reg, i, trim(p ->> 'name'), trim(p ->> 'birth_place'), (p ->> 'birth_date')::date, p ->> 'position', (p ->> 'number')::int);
    wajib := wajib || ('foto-' || i) || ('kartu-' || i);
  end loop;

  for o in select * from jsonb_array_elements(data -> 'officials') loop
    if coalesce(length(trim(o ->> 'name')), 0) not between 2 and 100
      or coalesce(length(trim(o ->> 'role')), 0) not between 2 and 60
      or private.wa(o ->> 'wa') !~ '^62[0-9]{8,13}$' then
      raise exception 'Data official belum lengkap.';
    end if;
    insert into public.officials (registration_id, name, role, wa)
    values (reg, trim(o ->> 'name'), trim(o ->> 'role'), private.wa(o ->> 'wa'));
  end loop;

  if exists (select 1 from unnest(wajib) w where not exists (
      select 1 from storage.objects s where s.bucket_id = 'pendaftaran' and s.name = reg::text || '/' || w || '.jpg')) then
    raise exception 'Ada berkas yang belum terunggah.';
  end if;

  nomor := 'GSL-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  update public.registrations set
    category_id = kat, reg_no = nomor, school = trim(data ->> 'school'), team = trim(data ->> 'team'),
    manager_name = trim(data ->> 'manager_name'), manager_wa = private.wa(data ->> 'manager_wa'),
    manager_email = lower(data ->> 'manager_email'), fee = c.registration_fee, status = 'menunggu',
    payment_status = case when c.registration_fee = 0 then 'gratis' else 'menunggu' end, submitted_at = now()
  where id = reg;
  return nomor;
end $$;

create function public.cek_status(nomor text, wa text) returns json
language plpgsql security definer set search_path = '' as $$
declare hasil json;
begin
  perform private.batasi('status', 20);
  select json_build_object('tim', r.team, 'sekolah', r.school, 'kompetisi', c.name,
      'status', r.status, 'pembayaran', r.payment_status, 'catatan', r.admin_note) into hasil
  from public.registrations r join public.competitions c on c.id = r.competition_id
  where r.reg_no = upper(trim(nomor)) and r.manager_wa = private.wa(wa);
  return hasil;
end $$;

-- Verifikasi oleh admin
create function public.verifikasi(reg uuid, keputusan text, catatan text) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.registrations;
begin
  select * into r from public.registrations where id = reg and status <> 'draf' for update;
  if r.id is null or not private.punya_peran(r.competition_id, array['super_admin','registration_admin','event_admin']) then
    raise exception 'Tidak punya akses.';
  end if;
  if keputusan not in ('disetujui','ditolak','menunggu') then raise exception 'Keputusan tidak valid.'; end if;
  if keputusan = 'disetujui' and r.payment_status not in ('lunas','gratis') then
    raise exception 'Pembayaran belum lunas.';
  end if;
  update public.registrations set status = keputusan, admin_note = nullif(left(trim(catatan), 500), '') where id = reg;
  insert into public.audit_logs (actor, action, table_name, row_id, details)
  values (auth.uid(), 'UPDATE', 'registrations', reg::text, jsonb_build_object('name', r.team || ' (' || keputusan || ')'));
end $$;

create function public.verifikasi_bayar(reg uuid, keputusan text) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.registrations;
begin
  select * into r from public.registrations where id = reg and status <> 'draf' and payment_status <> 'gratis' for update;
  if r.id is null or not private.punya_peran(r.competition_id, array['super_admin','finance_admin']) then
    raise exception 'Tidak punya akses.';
  end if;
  if keputusan not in ('lunas','ditolak','menunggu') then raise exception 'Keputusan tidak valid.'; end if;
  if r.status = 'disetujui' and keputusan <> 'lunas' then raise exception 'Batalkan persetujuan tim lebih dulu.'; end if;
  update public.registrations set payment_status = keputusan where id = reg;
  insert into public.audit_logs (actor, action, table_name, row_id, details)
  values (auth.uid(), 'UPDATE', 'registrations', reg::text, jsonb_build_object('name', r.team || ' (bayar: ' || keputusan || ')'));
end $$;

revoke execute on function public.verifikasi(uuid, text, text), public.verifikasi_bayar(uuid, text) from public, anon;
grant execute on function public.verifikasi(uuid, text, text), public.verifikasi_bayar(uuid, text) to authenticated;
grant execute on function public.alasan_tutup(uuid), public.mulai_pendaftaran(uuid),
  public.kirim_pendaftaran(uuid, jsonb), public.cek_status(text, text) to anon, authenticated;

-- Berkas peserta: TERTUTUP (bukan publik)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('pendaftaran', 'pendaftaran', false, 1048576, array['image/jpeg'])
on conflict (id) do nothing;

create policy "unggah berkas draf" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'pendaftaran' and private.boleh_unggah(objects.name));
create policy "petugas lihat berkas" on storage.objects for select to authenticated
  using (bucket_id = 'pendaftaran' and (private.is_super_admin() or exists (
    select 1 from public.registrations r where r.id::text = split_part(objects.name, '/', 1)
      and (private.punya_peran(r.competition_id, array['registration_admin','event_admin'])
        or (split_part(objects.name, '/', 2) = 'bukti.jpg' and private.punya_peran(r.competition_id, array['finance_admin']))))));
create policy "super admin hapus berkas" on storage.objects for delete to authenticated
  using (bucket_id = 'pendaftaran' and private.is_super_admin());
