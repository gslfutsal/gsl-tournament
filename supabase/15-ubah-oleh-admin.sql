-- GSL Tournament: hanya admin yang mengubah data tim. Jalankan SATU KALI setelah 14-tampilan.sql.

-- Akun manajer tidak dipakai lagi
revoke execute on function public.ubah_tim(uuid, jsonb), public.kirim_bukti(uuid, text),
  public.hubungkan_manajer(uuid, boolean) from public, anon, authenticated;
drop policy if exists "manajer tambah berkas" on storage.objects;
update public.registrations set manager_user_id = null where manager_user_id is not null;

create function private.boleh_kelola(reg uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.registrations r where r.id = reg and r.status <> 'draf'
    and private.punya_peran(r.competition_id, array['super_admin','registration_admin','event_admin']));
$$;

create function private.berkas_admin(nama text, pola text) returns boolean
language sql stable security definer set search_path = '' as $$
  select nama ~ pola and exists (select 1 from public.registrations r
    where r.id::text = split_part(nama, '/', 1) and private.boleh_kelola(r.id));
$$;

create policy "admin tambah berkas tim" on storage.objects for insert to authenticated
  with check (bucket_id = 'pendaftaran'
    and private.berkas_admin(objects.name, '^[0-9a-f-]{36}/(logo|foto|kartu)-[0-9a-f-]{36}\.jpg$'));
-- Berkas pemain yang dihapus atau diganti ikut dibuang
create policy "admin hapus berkas tim" on storage.objects for delete to authenticated
  using (bucket_id = 'pendaftaran'
    and private.berkas_admin(objects.name, '^[0-9a-f-]{36}/(logo|foto|kartu)(-[0-9a-f-]+)?\.jpg$'));

create function public.ubah_tim_admin(reg uuid, data jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  r public.registrations; lama jsonb; p jsonb; o jsonb; asal jsonb;
  foto text; kartu text; logo text; n int; i int := 0;
begin
  select * into r from public.registrations where id = reg for update;
  if r.id is null or not private.boleh_kelola(reg) then raise exception 'Tidak punya akses.'; end if;
  perform pg_advisory_xact_lock(hashtext(r.competition_id::text));

  if coalesce(length(trim(data ->> 'school')), 0) not between 3 and 120
    or coalesce(length(trim(data ->> 'team')), 0) not between 2 and 80
    or coalesce(length(trim(data ->> 'manager_name')), 0) not between 3 and 100
    or private.wa(data ->> 'manager_wa') !~ '^62[0-9]{8,13}$'
    or coalesce(data ->> 'manager_email', '') !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
    or length(data ->> 'manager_email') > 254 then
    raise exception 'Data tim atau manajer belum benar.';
  end if;
  if exists (select 1 from public.registrations where competition_id = r.competition_id and id <> reg
      and status in ('menunggu','disetujui')
      and lower(school) = lower(trim(data ->> 'school')) and lower(team) = lower(trim(data ->> 'team'))) then
    raise exception 'Nama tim ini sudah terdaftar.';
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

  -- Diubah panitia sendiri: status dan pembayaran tidak berubah
  update public.registrations set school = trim(data ->> 'school'), team = trim(data ->> 'team'),
    manager_name = trim(data ->> 'manager_name'), manager_wa = private.wa(data ->> 'manager_wa'),
    manager_email = trim(data ->> 'manager_email'),
    logo_file = coalesce(logo, logo_file), changed_at = now()
  where id = reg;
  -- Ada foto baru setelah jadwal hapus foto lewat: jadwalkan penghapusan lagi
  if exists (select 1 from jsonb_array_elements(data -> 'players') x
      where x ->> 'foto' is not null or x ->> 'kartu' is not null) then
    update public.competitions set photos_deleted_at = null where id = r.competition_id;
  end if;
  insert into public.audit_logs (actor, action, table_name, row_id, details)
  values (auth.uid(), 'UPDATE', 'registrations', reg::text, jsonb_build_object('name', trim(data ->> 'team') || ' (diubah admin)'));
end $$;

revoke execute on function public.ubah_tim_admin(uuid, jsonb) from public, anon;
grant execute on function public.ubah_tim_admin(uuid, jsonb) to authenticated;
