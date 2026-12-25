-- GSL Tournament, Fase 8: bagan gugur. Jalankan SATU KALI setelah 09-fase7.sql.

alter table public.matches add column slot int;
alter table public.matches alter column starts_at drop not null; -- bagan bisa dibuat sebelum jamnya ditentukan
create unique index matches_bagan on public.matches (competition_id, stage, slot) where slot is not null;

create or replace function private.laga_json(comp uuid, hanya_terbit boolean) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', m.id, 'kompetisi', c.name, 'slug', c.slug, 'babak', m.stage, 'slot', m.slot, 'waktu', m.starts_at, 'status', m.status,
    'id_a', m.home_id, 'id_b', m.away_id, 'tim_a', a.team, 'tim_b', b.team,
    'skor_a', m.home_score, 'skor_b', m.away_score, 'pen_a', m.home_pen, 'pen_b', m.away_pen,
    'gol', (select coalesce(jsonb_agg(jsonb_build_object('sisi', g.side, 'nomor', g.player_number, 'nama', g.player_name, 'jumlah', g.total)
              order by g.side, g.player_number), '[]'::jsonb) from public.goals g where g.match_id = m.id)
  ) order by m.starts_at nulls last,
    array_position(array['32 besar','16 besar','Perempat final','Semifinal','Perebutan juara 3','Final'], m.stage), m.slot), '[]'::jsonb)
  from public.matches m
  join public.competitions c on c.id = m.competition_id
  left join public.registrations a on a.id = m.home_id
  left join public.registrations b on b.id = m.away_id
  where (comp is null or m.competition_id = comp) and (not hanya_terbit or c.is_published);
$$;

create or replace function public.simpan_laga(laga uuid, comp uuid, babak text, waktu timestamptz, tim_a uuid, tim_b uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare m public.matches; t uuid; hasil uuid;
begin
  if laga is not null then
    select * into m from public.matches where id = laga for update;
    if m.id is null then raise exception 'Pertandingan tidak ditemukan.'; end if;
    comp := m.competition_id;
  end if;
  if not private.punya_peran(comp, array['super_admin','event_admin','match_admin']) then raise exception 'Tidak punya akses.'; end if;
  if waktu is null and m.slot is null then raise exception 'Isi tanggal dan jam.'; end if;
  if tim_a = tim_b then raise exception 'Kedua tim tidak boleh sama.'; end if;
  foreach t in array array[tim_a, tim_b] loop
    if t is not null and t is distinct from m.home_id and t is distinct from m.away_id and not exists (
      select 1 from public.registrations where id = t and competition_id = comp and status = 'disetujui') then
      raise exception 'Hanya tim yang sudah disetujui yang bisa dijadwalkan.';
    end if;
  end loop;
  if m.id is not null and m.status <> 'terjadwal' and (tim_a is distinct from m.home_id or tim_b is distinct from m.away_id) then
    raise exception 'Kembalikan status ke terjadwal sebelum mengganti tim.';
  end if;
  if exists (select 1 from public.matches where competition_id = comp and starts_at = waktu and id is distinct from laga) then
    raise exception 'Sudah ada pertandingan di tanggal dan jam itu.';
  end if;
  if laga is null then
    insert into public.matches (competition_id, stage, starts_at, home_id, away_id)
    values (comp, babak, waktu, tim_a, tim_b) returning id into hasil;
  else
    update public.matches set stage = babak, starts_at = waktu, home_id = tim_a, away_id = tim_b where id = laga;
    hasil := laga;
  end if;
  insert into public.audit_logs (actor, action, table_name, row_id, details)
  values (auth.uid(), case when laga is null then 'INSERT' else 'UPDATE' end, 'matches', hasil::text, jsonb_build_object('name', babak));
  return hasil;
end $$;

-- Babak pertandingan bagan tidak boleh diubah
create function private.jaga_babak() returns trigger language plpgsql set search_path = '' as $$
begin
  if old.slot is not null then new.stage := old.stage; end if;
  return new;
end $$;
create trigger jaga_babak before update on public.matches for each row execute function private.jaga_babak();

create function private.isi_tim(comp uuid, babak text, nomor int, pertama boolean, tim uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare t public.matches; lama uuid;
begin
  select * into t from public.matches where competition_id = comp and stage = babak and slot = nomor for update;
  if t.id is null then return; end if;
  lama := case when pertama then t.home_id else t.away_id end;
  if lama is not distinct from tim then return; end if;
  if t.status <> 'terjadwal' then
    raise exception 'Pertandingan % sudah dimainkan. Kembalikan dulu statusnya ke terjadwal.', babak;
  end if;
  if pertama then update public.matches set home_id = tim where id = t.id;
  else update public.matches set away_id = tim where id = t.id; end if;
end $$;

-- Pemenang otomatis maju; yang kalah di semifinal ke perebutan juara 3
create function private.majukan() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  urut text[] := array['32 besar','16 besar','Perempat final','Semifinal','Final'];
  i int; menang uuid; kalah uuid; a_menang boolean;
begin
  if new.slot is null then return null; end if;
  if new.status <> 'selesai' and old.status <> 'selesai' then return null; end if;
  i := array_position(urut, new.stage);
  if i is null or i = 5 then return null; end if;
  if new.status = 'selesai' then
    a_menang := new.home_score > new.away_score
      or (new.home_score = new.away_score and new.home_pen > new.away_pen);
    menang := case when a_menang then new.home_id else new.away_id end;
    kalah := case when a_menang then new.away_id else new.home_id end;
  end if;
  perform private.isi_tim(new.competition_id, urut[i + 1], (new.slot + 1) / 2, new.slot % 2 = 1, menang);
  if new.stage = 'Semifinal' then
    perform private.isi_tim(new.competition_id, 'Perebutan juara 3', 1, new.slot = 1, kalah);
  end if;
  return null;
end $$;
create trigger majukan after update of status, home_score, away_score, home_pen, away_pen on public.matches
  for each row execute function private.majukan();

create function public.buat_bagan(comp uuid, ukuran int, juara3 boolean, acak boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  urut text[] := array['32 besar','16 besar','Perempat final','Semifinal','Final'];
  mulai int; i int; n int; jumlah int; tim uuid[] := '{}';
begin
  if not private.punya_peran(comp, array['super_admin','event_admin','match_admin']) then raise exception 'Tidak punya akses.'; end if;
  perform pg_advisory_xact_lock(hashtext(comp::text));
  if ukuran not in (4, 8, 16, 32) then raise exception 'Ukuran bagan tidak valid.'; end if;
  if exists (select 1 from public.matches where competition_id = comp and slot is not null) then
    raise exception 'Bagan sudah ada. Hapus dulu kalau ingin membuat ulang.';
  end if;
  if acak then
    select coalesce(array_agg(id order by gen_random_uuid()), '{}') into tim
      from public.registrations where competition_id = comp and status = 'disetujui';
    if cardinality(tim) < ukuran / 2 + 1 or cardinality(tim) > ukuran then
      raise exception 'Ada % tim disetujui. Untuk diundi otomatis, bagan % butuh % sampai % tim.',
        cardinality(tim), ukuran, ukuran / 2 + 1, ukuran;
    end if;
  end if;
  mulai := case ukuran when 32 then 1 when 16 then 2 when 8 then 3 else 4 end;
  n := ukuran / 2;
  for i in mulai..5 loop
    for jumlah in 1..n loop
      insert into public.matches (competition_id, stage, slot, home_id, away_id)
      values (comp, urut[i], jumlah,
        case when i = mulai then tim[jumlah] end,
        case when i = mulai then tim[jumlah + ukuran / 2] end);
    end loop;
    n := n / 2;
  end loop;
  -- Undian otomatis: tim tanpa lawan langsung maju ke babak berikutnya (bye)
  if acak then
    for jumlah in cardinality(tim) - ukuran / 2 + 1 .. ukuran / 2 loop
      perform private.isi_tim(comp, urut[mulai + 1], (jumlah + 1) / 2, jumlah % 2 = 1, tim[jumlah]);
      delete from public.matches where competition_id = comp and stage = urut[mulai] and slot = jumlah;
    end loop;
  end if;
  if juara3 then
    insert into public.matches (competition_id, stage, slot) values (comp, 'Perebutan juara 3', 1);
  end if;
  insert into public.audit_logs (actor, action, table_name, row_id, details)
  values (auth.uid(), 'INSERT', 'matches', comp::text, jsonb_build_object('name', 'Buat bagan ' || ukuran || ' tim'));
end $$;

create function public.hapus_bagan(comp uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.punya_peran(comp, array['super_admin','event_admin','match_admin']) then raise exception 'Tidak punya akses.'; end if;
  delete from public.matches where competition_id = comp and slot is not null;
  insert into public.audit_logs (actor, action, table_name, row_id, details)
  values (auth.uid(), 'DELETE', 'matches', comp::text, jsonb_build_object('name', 'Hapus bagan'));
end $$;

revoke execute on function public.buat_bagan(uuid, int, boolean, boolean), public.hapus_bagan(uuid) from public, anon;
grant execute on function public.buat_bagan(uuid, int, boolean, boolean), public.hapus_bagan(uuid) to authenticated;
