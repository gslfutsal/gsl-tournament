-- GSL Tournament, Fase 6: portal Team Manager. Jalankan SATU KALI setelah 06-fase5.sql.

alter table public.competitions add column edit_deadline date;
alter table public.registrations add column manager_user_id uuid references public.profiles(id) on delete set null;
alter table public.registrations add column logo_file text;
alter table public.registrations add column bukti_file text;
alter table public.registrations add column changed_at timestamptz;
alter table public.players add column foto_path text;
alter table public.players add column kartu_path text;
update public.players set foto_path = registration_id || '/foto-' || idx || '.jpg',
  kartu_path = registration_id || '/kartu-' || idx || '.jpg';

create function private.isi_berkas() returns trigger language plpgsql set search_path = '' as $$
begin
  new.foto_path := coalesce(new.foto_path, new.registration_id || '/foto-' || new.idx || '.jpg');
  new.kartu_path := coalesce(new.kartu_path, new.registration_id || '/kartu-' || new.idx || '.jpg');
  return new;
end $$;
create trigger isi_berkas before insert on public.players for each row execute function private.isi_berkas();

-- Manajer hanya melihat tim miliknya
create function private.tim_saya(reg uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.registrations
    where id = reg and manager_user_id = (select auth.uid()) and status <> 'draf');
$$;
create function private.bisa_ubah(reg uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.tim_saya(reg) and exists (
    select 1 from public.registrations r join public.competitions c on c.id = r.competition_id
    where r.id = reg and c.status <> 'finished'
      and c.edit_deadline >= (now() at time zone 'Asia/Jakarta')::date);
$$;

create policy "manajer lihat timnya" on public.registrations for select to authenticated
  using (manager_user_id = (select auth.uid()) and status <> 'draf');
create policy "manajer lihat pemainnya" on public.players for select to authenticated
  using (private.tim_saya(registration_id));
create policy "manajer lihat officialnya" on public.officials for select to authenticated
  using (private.tim_saya(registration_id));
create policy "manajer lihat kompetisinya" on public.competitions for select to authenticated
  using (exists (select 1 from public.registrations r where r.competition_id = competitions.id
    and r.manager_user_id = (select auth.uid())));

-- Berkas: manajer melihat foldernya, dan hanya MENAMBAH file baru (tidak menimpa atau menghapus)
create function private.folder_saya(nama text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.registrations
    where id::text = split_part(nama, '/', 1) and private.tim_saya(id));
$$;
create function private.boleh_tambah(nama text) returns boolean
language sql stable security definer set search_path = '' as $$
  select nama ~ '^[0-9a-f-]{36}/(logo|bukti|foto|kartu)-[0-9a-f-]{36}\.jpg$'
    and exists (select 1 from public.registrations r where r.id::text = split_part(nama, '/', 1)
      and private.tim_saya(r.id)
      and (private.bisa_ubah(r.id)
        or (split_part(nama, '/', 2) like 'bukti-%' and r.payment_status in ('menunggu','ditolak'))))
    and (select count(*) from storage.objects o where o.bucket_id = 'pendaftaran'
      and split_part(o.name, '/', 1) = split_part(nama, '/', 1)) < 150;
$$;
create policy "manajer lihat berkasnya" on storage.objects for select to authenticated
  using (bucket_id = 'pendaftaran' and private.folder_saya(objects.name));
create policy "manajer tambah berkas" on storage.objects for insert to authenticated
  with check (bucket_id = 'pendaftaran' and private.boleh_tambah(objects.name));

drop policy "petugas lihat berkas" on storage.objects;
create policy "petugas lihat berkas" on storage.objects for select to authenticated
  using (bucket_id = 'pendaftaran' and (private.is_super_admin() or exists (
    select 1 from public.registrations r where r.id::text = split_part(objects.name, '/', 1)
      and (private.punya_peran(r.competition_id, array['registration_admin','event_admin'])
        or (split_part(objects.name, '/', 2) like 'bukti%' and private.punya_peran(r.competition_id, array['finance_admin']))))));

-- Admin menghubungkan akun ke tim (berdasarkan email manajer)
create function public.hubungkan_manajer(reg uuid, putus boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.registrations; akun uuid;
begin
  select * into r from public.registrations where id = reg and status <> 'draf' for update;
  if r.id is null or not private.punya_peran(r.competition_id, array['super_admin','registration_admin','event_admin']) then
    raise exception 'Tidak punya akses.';
  end if;
  if not putus then
    select id into akun from public.profiles where lower(email) = lower(r.manager_email) limit 1;
    if akun is null then raise exception 'Belum ada akun dengan email manajer ini. Buat dulu di Supabase.'; end if;
    insert into public.user_roles (user_id, role) values (akun, 'team_manager') on conflict do nothing;
  end if;
  update public.registrations set manager_user_id = akun where id = reg;
  insert into public.audit_logs (actor, action, table_name, row_id, details)
  values (auth.uid(), 'UPDATE', 'registrations', reg::text,
    jsonb_build_object('name', r.team || case when putus then ' (akun manajer diputus)' else ' (akun manajer dihubungkan)' end));
end $$;

create function private.berkas_sah(reg uuid, path text, awalan text) returns boolean
language sql stable security definer set search_path = '' as $$
  select path like reg::text || '/' || awalan || '-%' and exists (
    select 1 from storage.objects where bucket_id = 'pendaftaran' and name = path);
$$;

create function public.ubah_tim(reg uuid, data jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  r public.registrations; lama jsonb; p jsonb; o jsonb; asal jsonb;
  foto text; kartu text; logo text; n int; i int := 0;
begin
  select * into r from public.registrations where id = reg for update;
  if r.id is null or not private.bisa_ubah(reg) then raise exception 'Perubahan data sudah ditutup.'; end if;
  perform pg_advisory_xact_lock(hashtext(r.competition_id::text));

  if coalesce(length(trim(data ->> 'school')), 0) not between 3 and 120
    or coalesce(length(trim(data ->> 'team')), 0) not between 2 and 80
    or coalesce(length(trim(data ->> 'manager_name')), 0) not between 3 and 100
    or private.wa(data ->> 'manager_wa') !~ '^62[0-9]{8,13}$' then
    raise exception 'Data tim atau manajer belum benar.';
  end if;
  if exists (select 1 from public.registrations where competition_id = r.competition_id and id <> reg
      and status in ('menunggu','disetujui')
      and lower(school) = lower(trim(data ->> 'school')) and lower(team) = lower(trim(data ->> 'team'))) then
    raise exception 'Nama tim ini sudah terdaftar.';
  end if;
  if r.status = 'ditolak' then
    if (select count(*) from public.registrations where competition_id = r.competition_id and status in ('menunggu','disetujui'))
       >= (select team_quota from public.competitions where id = r.competition_id)
      or (select count(*) from public.registrations where category_id = r.category_id and status in ('menunggu','disetujui'))
       >= (select team_quota from public.categories where id = r.category_id) then
      raise exception 'Kuota tim sudah penuh.';
    end if;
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

  logo := data ->> 'logo';
  if logo is not null and not private.berkas_sah(reg, logo, 'logo') then raise exception 'Logo belum terunggah.'; end if;

  select coalesce(jsonb_object_agg(id, to_jsonb(x)), '{}'::jsonb) into lama
    from public.players x where registration_id = reg;
  delete from public.players where registration_id = reg;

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
    asal := lama -> (p ->> 'id');
    foto := coalesce(p ->> 'foto', asal ->> 'foto_path');
    kartu := coalesce(p ->> 'kartu', asal ->> 'kartu_path');
    if foto is null or kartu is null
      or (p ->> 'foto' is not null and not private.berkas_sah(reg, foto, 'foto'))
      or (p ->> 'kartu' is not null and not private.berkas_sah(reg, kartu, 'kartu')) then
      raise exception 'Foto atau kartu pelajar pemain ke-% belum ada.', i;
    end if;
    insert into public.players (registration_id, idx, name, birth_place, birth_date, position, number, foto_path, kartu_path)
    values (reg, i, trim(p ->> 'name'), trim(p ->> 'birth_place'), (p ->> 'birth_date')::date,
      p ->> 'position', (p ->> 'number')::int, foto, kartu);
  end loop;

  delete from public.officials where registration_id = reg;
  for o in select * from jsonb_array_elements(data -> 'officials') loop
    if coalesce(length(trim(o ->> 'name')), 0) not between 2 and 100
      or coalesce(length(trim(o ->> 'role')), 0) not between 2 and 60
      or private.wa(o ->> 'wa') !~ '^62[0-9]{8,13}$' then
      raise exception 'Data official belum lengkap.';
    end if;
    insert into public.officials (registration_id, name, role, wa)
    values (reg, trim(o ->> 'name'), trim(o ->> 'role'), private.wa(o ->> 'wa'));
  end loop;

  -- Setiap perubahan harus diverifikasi ulang
  update public.registrations set school = trim(data ->> 'school'), team = trim(data ->> 'team'),
    manager_name = trim(data ->> 'manager_name'), manager_wa = private.wa(data ->> 'manager_wa'),
    logo_file = coalesce(logo, logo_file), status = 'menunggu', changed_at = now()
  where id = reg;
  insert into public.audit_logs (actor, action, table_name, row_id, details)
  values (auth.uid(), 'UPDATE', 'registrations', reg::text, jsonb_build_object('name', trim(data ->> 'team') || ' (diubah manajer)'));
end $$;

create function public.kirim_bukti(reg uuid, path text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.tim_saya(reg) or not private.berkas_sah(reg, path, 'bukti') then raise exception 'Bukti tidak valid.'; end if;
  update public.registrations set bukti_file = path, payment_status = 'menunggu', changed_at = now()
    where id = reg and payment_status in ('menunggu','ditolak');
  if not found then raise exception 'Pembayaran sudah tidak bisa diubah.'; end if;
end $$;

revoke execute on function public.hubungkan_manajer(uuid, boolean), public.ubah_tim(uuid, jsonb), public.kirim_bukti(uuid, text) from public, anon;
grant execute on function public.hubungkan_manajer(uuid, boolean), public.ubah_tim(uuid, jsonb), public.kirim_bukti(uuid, text) to authenticated;
