-- GSL Tournament, Fase 7: jadwal, skor, pencetak gol. Jalankan SATU KALI setelah 08-tambahan.sql.

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions(id) on delete cascade,
  stage text not null check (stage in ('Penyisihan grup / liga','32 besar','16 besar','Perempat final','Semifinal','Perebutan juara 3','Final')),
  starts_at timestamptz not null,
  home_id uuid references public.registrations(id) on delete set null,
  away_id uuid references public.registrations(id) on delete set null,
  status text not null default 'terjadwal' check (status in ('terjadwal','berlangsung','selesai')),
  home_score int check (home_score between 0 and 99),
  away_score int check (away_score between 0 and 99),
  home_pen int check (home_pen between 0 and 99),
  away_pen int check (away_pen between 0 and 99),
  check (home_id is null or home_id <> away_id),
  unique (competition_id, starts_at)
);
create table public.goals (
  match_id uuid not null references public.matches(id) on delete cascade,
  side text not null check (side in ('a','b')),
  player_number int not null,
  player_name text not null,
  total int not null check (total between 1 and 99),
  primary key (match_id, side, player_number)
);
-- Tabel tertutup: semua akses lewat fungsi di bawah
alter table public.matches enable row level security;
alter table public.goals enable row level security;
revoke all on public.matches, public.goals from anon, authenticated;

create function private.laga_json(comp uuid, hanya_terbit boolean) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', m.id, 'kompetisi', c.name, 'slug', c.slug, 'babak', m.stage, 'waktu', m.starts_at, 'status', m.status,
    'id_a', m.home_id, 'id_b', m.away_id, 'tim_a', a.team, 'tim_b', b.team,
    'skor_a', m.home_score, 'skor_b', m.away_score, 'pen_a', m.home_pen, 'pen_b', m.away_pen,
    'gol', (select coalesce(jsonb_agg(jsonb_build_object('sisi', g.side, 'nomor', g.player_number, 'nama', g.player_name, 'jumlah', g.total)
              order by g.side, g.player_number), '[]'::jsonb) from public.goals g where g.match_id = m.id)
  ) order by m.starts_at), '[]'::jsonb)
  from public.matches m
  join public.competitions c on c.id = m.competition_id
  left join public.registrations a on a.id = m.home_id
  left join public.registrations b on b.id = m.away_id
  where (comp is null or m.competition_id = comp) and (not hanya_terbit or c.is_published);
$$;

-- Publik: hanya kompetisi terbit; nama tim, nama dan nomor pencetak gol
create function public.jadwal_publik() returns jsonb
language sql stable security definer set search_path = '' as $$
  select private.laga_json(null, true);
$$;

create function public.data_laga(comp uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.punya_peran(comp, array['super_admin','event_admin','match_admin','score_operator']) then
    raise exception 'Tidak punya akses.';
  end if;
  return jsonb_build_object('laga', private.laga_json(comp, false), 'tim', (
    select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'nama', r.team, 'sekolah', r.school, 'status', r.status,
      'pemain', (select coalesce(jsonb_agg(jsonb_build_object('nomor', p.number, 'nama', p.name) order by p.number), '[]'::jsonb)
                 from public.players p where p.registration_id = r.id)) order by r.team), '[]'::jsonb)
    from public.registrations r
    where r.competition_id = comp and (r.status = 'disetujui'
      or exists (select 1 from public.matches m where m.home_id = r.id or m.away_id = r.id))));
end $$;

create function public.simpan_laga(laga uuid, comp uuid, babak text, waktu timestamptz, tim_a uuid, tim_b uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare m public.matches; t uuid; hasil uuid;
begin
  if laga is not null then
    select * into m from public.matches where id = laga for update;
    if m.id is null then raise exception 'Pertandingan tidak ditemukan.'; end if;
    comp := m.competition_id;
  end if;
  if not private.punya_peran(comp, array['super_admin','event_admin','match_admin']) then raise exception 'Tidak punya akses.'; end if;
  if waktu is null then raise exception 'Isi tanggal dan jam.'; end if;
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

create function public.hapus_laga(laga uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.matches;
begin
  select * into m from public.matches where id = laga;
  if m.id is null or not private.punya_peran(m.competition_id, array['super_admin','event_admin','match_admin']) then
    raise exception 'Tidak punya akses.';
  end if;
  delete from public.matches where id = laga;
  insert into public.audit_logs (actor, action, table_name, row_id, details)
  values (auth.uid(), 'DELETE', 'matches', laga::text, jsonb_build_object('name', m.stage));
end $$;

create function public.isi_hasil(laga uuid, kondisi text, a int, b int, pa int, pb int, gol jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.matches; g jsonb; nama text; tim uuid;
begin
  select * into m from public.matches where id = laga for update;
  if m.id is null or not private.punya_peran(m.competition_id, array['super_admin','event_admin','match_admin','score_operator']) then
    raise exception 'Tidak punya akses.';
  end if;
  if kondisi not in ('terjadwal','berlangsung','selesai') then raise exception 'Status tidak valid.'; end if;
  delete from public.goals where match_id = laga;
  if kondisi = 'terjadwal' then
    a := null; b := null; pa := null; pb := null;
  else
    if m.home_id is null or m.away_id is null then raise exception 'Tentukan kedua tim lebih dulu.'; end if;
    if a is null or b is null then raise exception 'Isi skor kedua tim.'; end if;
    if a <> b or m.stage = 'Penyisihan grup / liga' then
      pa := null; pb := null;
    elsif kondisi = 'selesai' and (pa is null or pb is null or pa = pb) then
      raise exception 'Skor seri pada babak gugur: isi adu penalti, dan hasilnya tidak boleh sama.';
    end if;
    for g in select * from jsonb_array_elements(gol) loop
      tim := case g ->> 'sisi' when 'a' then m.home_id when 'b' then m.away_id end;
      select p.name into nama from public.players p where p.registration_id = tim and p.number = (g ->> 'nomor')::int;
      if nama is null then raise exception 'Pemain pencetak gol tidak ditemukan.'; end if;
      insert into public.goals (match_id, side, player_number, player_name, total)
      values (laga, g ->> 'sisi', (g ->> 'nomor')::int, nama, (g ->> 'jumlah')::int);
    end loop;
    if (select coalesce(sum(total), 0) from public.goals where match_id = laga and side = 'a') > a
      or (select coalesce(sum(total), 0) from public.goals where match_id = laga and side = 'b') > b then
      raise exception 'Jumlah gol pemain melebihi skor tim.';
    end if;
  end if;
  update public.matches set status = kondisi, home_score = a, away_score = b, home_pen = pa, away_pen = pb where id = laga;
  insert into public.audit_logs (actor, action, table_name, row_id, details)
  values (auth.uid(), 'UPDATE', 'matches', laga::text,
    jsonb_build_object('name', m.stage || ' (' || kondisi || coalesce(' ' || a || '-' || b, '') || ')'));
end $$;

revoke execute on function public.data_laga(uuid), public.simpan_laga(uuid, uuid, text, timestamptz, uuid, uuid),
  public.hapus_laga(uuid), public.isi_hasil(uuid, text, int, int, int, int, jsonb) from public, anon;
grant execute on function public.data_laga(uuid), public.simpan_laga(uuid, uuid, text, timestamptz, uuid, uuid),
  public.hapus_laga(uuid), public.isi_hasil(uuid, text, int, int, int, int, jsonb) to authenticated;
grant execute on function public.jadwal_publik() to anon, authenticated;
