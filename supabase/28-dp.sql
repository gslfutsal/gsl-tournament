-- GSL Tournament: daftar dengan DP (setengah biaya) dan data pemain menyusul.
-- Jalankan SATU KALI setelah 27-tim-peserta.sql (aman diulang).

alter table public.competitions
  add column if not exists dp_days int check (dp_days between 0 and 60); -- NULL = tanpa DP

alter table public.registrations
  add column if not exists dp boolean not null default false,
  add column if not exists dp_paid boolean not null default false,
  add column if not exists dp_token uuid unique;

alter table public.registrations drop constraint if exists registrations_status_check;
alter table public.registrations add constraint registrations_status_check
  check (status in ('draf','booking','menunggu','disetujui','ditolak'));
alter table public.registrations drop constraint if exists registrations_payment_status_check;
alter table public.registrations add constraint registrations_payment_status_check
  check (payment_status in ('menunggu','dp','lunas','ditolak','gratis'));

-- Batas pelunasan: H-sekian sebelum tanggal mulai. NULL kalau tanggal belum ada.
create or replace function private.batas_dp(c public.competitions) returns date
language sql immutable set search_path = '' as $$ select c.start_date - c.dp_days $$;

create or replace function private.lewat_dp(c public.competitions) returns boolean
language sql stable set search_path = '' as $$
  select coalesce((now() at time zone 'Asia/Jakarta')::date > private.batas_dp(c), false)
$$;

-- Tahap 2 boleh dibuka hanya setelah DP diverifikasi dan data pemain belum ada
create or replace function private.siap_lengkap(reg uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.registrations r join public.competitions c on c.id = r.competition_id
    where r.id = reg and r.dp and r.dp_paid and r.status = 'menunggu' and r.payment_status = 'dp'
      and c.status <> 'finished' and not private.lewat_dp(c)
      and not exists (select 1 from public.players p where p.registration_id = r.id));
$$;

create or replace function private.boleh_unggah(nama text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.registrations r where r.id::text = split_part(nama, '/', 1) and (
    (r.status = 'draf' and r.created_at > now() - interval '2 hours'
      and nama ~ '^[0-9a-f-]{36}/(logo|bukti|foto-([1-9]|[12][0-9]|30)|kartu-([1-9]|[12][0-9]|30))\.jpg$')
    or (nama ~ '^[0-9a-f-]{36}/(lunas|foto-([1-9]|[12][0-9]|30)|kartu-([1-9]|[12][0-9]|30))\.jpg$'
      and private.siap_lengkap(r.id))));
$$;

-- Tahap 1: amankan slot
create or replace function public.kirim_booking(reg uuid, data jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare r public.registrations; c public.competitions; alasan text; kat uuid; nomor text;
begin
  select * into r from public.registrations where id = reg and status = 'draf'
    and created_at > now() - interval '2 hours' for update;
  if r.id is null then raise exception 'Sesi pendaftaran berakhir. Muat ulang halaman.'; end if;
  perform pg_advisory_xact_lock(hashtext(r.competition_id::text));
  alasan := public.alasan_tutup(r.competition_id);
  if alasan is not null then raise exception '%', alasan; end if;
  select * into c from public.competitions where id = r.competition_id;
  if c.dp_days is null or c.registration_fee = 0 or private.lewat_dp(c) then
    raise exception 'Pendaftaran dengan DP tidak tersedia.';
  end if;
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
  if exists (select 1 from public.registrations where competition_id = c.id and status in ('booking','menunggu','disetujui')
      and lower(school) = lower(trim(data ->> 'school')) and lower(team) = lower(trim(data ->> 'team'))) then
    raise exception 'Tim ini sudah terdaftar.';
  end if;
  if exists (select 1 from unnest(array['logo','bukti']) w where not exists (
      select 1 from storage.objects s where s.bucket_id = 'pendaftaran' and s.name = reg::text || '/' || w || '.jpg')) then
    raise exception 'Ada berkas yang belum terunggah.';
  end if;
  nomor := 'GSL-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  update public.registrations set
    category_id = kat, reg_no = nomor, school = trim(data ->> 'school'), team = trim(data ->> 'team'),
    manager_name = trim(data ->> 'manager_name'), manager_wa = private.wa(data ->> 'manager_wa'),
    manager_email = lower(data ->> 'manager_email'), fee = c.registration_fee, status = 'booking',
    payment_status = 'menunggu', dp = true, dp_token = gen_random_uuid(), submitted_at = now()
  where id = reg;
  return nomor;
end $$;

-- Admin keuangan memeriksa bukti DP
create or replace function public.verifikasi_dp(reg uuid, terima boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.registrations; c public.competitions;
begin
  select * into r from public.registrations where id = reg and status = 'booking' for update;
  if r.id is null or not private.punya_peran(r.competition_id, array['super_admin','finance_admin']) then
    raise exception 'Tidak punya akses.';
  end if;
  perform pg_advisory_xact_lock(hashtext(r.competition_id::text));
  select * into c from public.competitions where id = r.competition_id;
  if terima then
    if (select count(*) from public.registrations where competition_id = c.id and status in ('menunggu','disetujui')) >= c.team_quota
      or (select count(*) from public.registrations where category_id = r.category_id and status in ('menunggu','disetujui'))
         >= (select team_quota from public.categories where id = r.category_id) then
      raise exception 'Kuota sudah penuh. DP tidak bisa diterima.';
    end if;
    update public.registrations set status = 'menunggu', payment_status = 'dp', dp_paid = true where id = reg;
  else
    update public.registrations set status = 'ditolak', payment_status = 'ditolak' where id = reg;
  end if;
  insert into public.audit_logs (actor, action, table_name, row_id, details)
  values (auth.uid(), 'UPDATE', 'registrations', reg::text,
    jsonb_build_object('name', r.team || case when terima then ' (DP diterima)' else ' (DP ditolak)' end));
end $$;

-- Jaga-jaga: keputusan lama tidak boleh melompati tahap DP
create or replace function private.jaga_dp() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.status = 'booking' and new.status in ('menunggu','disetujui') and not new.dp_paid then
    raise exception 'Verifikasi DP lebih dulu.';
  end if;
  if old.status = 'booking' and new.payment_status = 'lunas' then raise exception 'Verifikasi DP lebih dulu.'; end if;
  if new.dp and ((new.status = 'disetujui' and old.status <> 'disetujui')
      or (new.payment_status = 'lunas' and old.payment_status <> 'lunas'))
    and not exists (select 1 from public.players p where p.registration_id = new.id) then
    raise exception 'Data pemain tim ini belum diisi.';
  end if;
  -- Sebelum pemain diisi, status "DP" dijaga supaya link tim tetap berlaku
  if new.dp_paid and old.payment_status = 'dp' and new.payment_status <> 'dp'
    and not exists (select 1 from public.players p where p.registration_id = new.id) then
    raise exception 'Menunggu tim mengisi pemain dan mengirim pelunasan lewat link.';
  end if;
  return new;
end $$;
drop trigger if exists jaga_dp on public.registrations;
create trigger jaga_dp before update of status, payment_status on public.registrations
  for each row execute function private.jaga_dp();

-- Isi halaman tahap 2. Hanya server website (setelah token cocok), tanpa nomor telepon.
create or replace function public.info_dp(token uuid) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'tim', r.team, 'sekolah', r.school, 'kompetisi', c.name, 'biaya', r.fee, 'manajer', r.manager_name, 'logo', coalesce(r.logo_file, r.id::text || '/logo.jpg'),
    'kategori', (select name from public.categories where id = r.category_id),
    'sisa', r.fee - floor(r.fee / 2), 'batas', private.batas_dp(c),
    'umum', c.identity_doc = 'ktp', 'maksPemain', c.max_players, 'maksOfficial', c.max_officials,
    'rekening', (select coalesce(json_agg(b), '[]'::json) from public.bank_accounts b),
    'keadaan', case
      when private.siap_lengkap(r.id) then 'siap'
      when exists (select 1 from public.players p where p.registration_id = r.id) then 'sudah'
      when r.status = 'booking' then 'belum'
      when private.lewat_dp(c) then 'lewat'
      else 'batal' end)
  from public.registrations r join public.competitions c on c.id = r.competition_id
  where r.dp_token = token;
$$;

-- Dipanggil server setelah CAPTCHA lolos
create or replace function public.buka_lengkap(token uuid, ip text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare reg uuid;
begin
  perform set_config('request.headers', json_build_object('x-forwarded-for', ip)::text, true);
  perform private.batasi('lengkapi', 10);
  select id into reg from public.registrations where dp_token = token;
  if reg is null or not private.siap_lengkap(reg) then raise exception 'Link ini sudah tidak berlaku.'; end if;
  return reg;
end $$;

-- Tahap 2: pemain, official, dan bukti pelunasan
create or replace function public.kirim_lengkap(token uuid, data jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare
  r public.registrations; c public.competitions; p jsonb; o jsonb; n int; i int := 0; wajib text[] := array['lunas'];
begin
  select * into r from public.registrations where dp_token = token for update;
  if r.id is null or not private.siap_lengkap(r.id) then raise exception 'Link ini sudah tidak berlaku.'; end if;
  select * into c from public.competitions where id = r.competition_id;
  if coalesce(data ->> 'setuju', '') <> 'true' then raise exception 'Pernyataan persetujuan wajib dicentang.'; end if;
  if jsonb_typeof(data -> 'players') is distinct from 'array' or jsonb_typeof(data -> 'officials') is distinct from 'array' then
    raise exception 'Data pemain tidak lengkap.';
  end if;
  n := jsonb_array_length(data -> 'players');
  if n not between 10 and c.max_players then raise exception 'Jumlah pemain harus 10 sampai %.', c.max_players; end if;
  if (select count(*) from jsonb_array_elements(data -> 'players') x where x ->> 'position' = 'Kiper') <> 2 then
    raise exception 'Harus ada tepat 2 kiper.';
  end if;
  if jsonb_array_length(data -> 'officials') > c.max_officials then raise exception 'Official maksimal % orang.', c.max_officials; end if;
  if (select count(distinct x ->> 'number') from jsonb_array_elements(data -> 'players') x) <> n then
    raise exception 'Nomor punggung tidak boleh sama.';
  end if;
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
    values (r.id, i, trim(p ->> 'name'), trim(p ->> 'birth_place'), (p ->> 'birth_date')::date, p ->> 'position', (p ->> 'number')::int);
    wajib := wajib || ('foto-' || i) || ('kartu-' || i);
  end loop;
  for o in select * from jsonb_array_elements(data -> 'officials') loop
    if coalesce(length(trim(o ->> 'name')), 0) not between 2 and 100
      or coalesce(length(trim(o ->> 'role')), 0) not between 2 and 60
      or private.wa(o ->> 'wa') !~ '^62[0-9]{8,13}$' then
      raise exception 'Data official belum lengkap.';
    end if;
    insert into public.officials (registration_id, name, role, wa)
    values (r.id, trim(o ->> 'name'), trim(o ->> 'role'), private.wa(o ->> 'wa'));
  end loop;
  -- siap_lengkap tidak bisa dipakai lagi di sini karena pemain sudah disisipkan
  if exists (select 1 from unnest(wajib) w where not exists (
      select 1 from storage.objects s where s.bucket_id = 'pendaftaran' and s.name = r.id::text || '/' || w || '.jpg')) then
    raise exception 'Ada berkas yang belum terunggah.';
  end if;
  update public.registrations set payment_status = 'menunggu', changed_at = now() where id = r.id;
  return r.reg_no;
end $$;

revoke execute on function public.kirim_booking(uuid, jsonb), public.verifikasi_dp(uuid, boolean),
  public.info_dp(uuid), public.buka_lengkap(uuid, text), public.kirim_lengkap(uuid, jsonb)
  from public, anon, authenticated;
grant execute on function public.kirim_booking(uuid, jsonb), public.kirim_lengkap(uuid, jsonb) to anon, authenticated;
grant execute on function public.verifikasi_dp(uuid, boolean) to authenticated;
grant execute on function public.info_dp(uuid), public.buka_lengkap(uuid, text) to service_role;
