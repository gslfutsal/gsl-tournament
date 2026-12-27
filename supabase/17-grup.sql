-- GSL Tournament: fase grup lalu sistem gugur (8 dan 16 tim). Jalankan SATU KALI setelah 16-jenis-identitas.sql.

alter table public.competitions add column group_qualifiers int not null default 2 check (group_qualifiers in (1, 2));
alter table public.matches add column group_name text check (group_name in ('A','B','C','D'));

create table public.group_setups (
  competition_id uuid primary key references public.competitions(id) on delete cascade,
  team_count int not null check (team_count in (8, 16)),
  qualifiers int not null check (qualifiers in (1, 2))
);
create table public.group_teams (
  competition_id uuid not null references public.group_setups(competition_id) on delete cascade,
  registration_id uuid not null references public.registrations(id) on delete cascade,
  group_name text not null check (group_name in ('A','B','C','D')),
  draw_rank int check (draw_rank between 1 and 4), -- diisi hanya kalau seri total (hasil undian)
  primary key (competition_id, registration_id)
);
-- Tabel tertutup: semua akses lewat fungsi
alter table public.group_setups enable row level security;
alter table public.group_teams enable row level security;
revoke all on public.group_setups, public.group_teams from anon, authenticated;

-- Urutan: poin, selisih gol, jumlah gol, head to head, lalu hasil undian
create function private.klasemen(comp uuid)
returns table (grup text, tim uuid, main int, menang int, seri int, kalah int, gm int, gk int, poin int, peringkat int)
language sql stable security definer set search_path = '' as $$
  with laga as (
    select group_name g, home_id t, away_id lawan, home_score a, away_score b from public.matches
      where competition_id = comp and group_name is not null and status = 'selesai'
    union all
    select group_name, away_id, home_id, away_score, home_score from public.matches
      where competition_id = comp and group_name is not null and status = 'selesai'
  ), dasar as (
    select gt.group_name g, gt.registration_id t, gt.draw_rank u,
      count(l.t)::int main,
      (count(*) filter (where l.a > l.b))::int w,
      (count(*) filter (where l.a = l.b))::int d,
      (count(*) filter (where l.a < l.b))::int k,
      coalesce(sum(l.a), 0)::int gm, coalesce(sum(l.b), 0)::int gk,
      (3 * count(*) filter (where l.a > l.b) + count(*) filter (where l.a = l.b))::int pts
    from public.group_teams gt left join laga l on l.g = gt.group_name and l.t = gt.registration_id
    where gt.competition_id = comp
    group by gt.group_name, gt.registration_id, gt.draw_rank
  ), h2h as (
    select x.t,
      coalesce(sum(case when l.a > l.b then 3 when l.a = l.b then 1 else 0 end), 0) hp,
      coalesce(sum(l.a - l.b), 0) hsg,
      coalesce(sum(l.a), 0) hgm
    from dasar x
    left join dasar y on y.g = x.g and y.t <> x.t and y.pts = x.pts and y.gm - y.gk = x.gm - x.gk and y.gm = x.gm
    left join laga l on l.t = x.t and l.lawan = y.t
    group by x.t
  )
  select x.g, x.t, x.main, x.w, x.d, x.k, x.gm, x.gk, x.pts,
    (rank() over (partition by x.g order by x.pts desc, x.gm - x.gk desc, x.gm desc, h.hp desc, h.hsg desc, h.hgm desc, x.u asc nulls last))::int
  from dasar x join h2h h on h.t = x.t;
$$;

create function private.grup_selesai(comp uuid, g text) returns boolean
language sql stable security definer set search_path = '' as $$
  select count(*) = 6 from public.matches
    where competition_id = comp and group_name = g and status = 'selesai' and home_id is not null and away_id is not null;
$$;

-- Mengisi bagan gugur dari peringkat satu grup
create function private.isi_lolos(comp uuid, g text) returns void
language plpgsql security definer set search_path = '' as $$
declare s public.group_setups; r record; tim uuid; n int;
begin
  select * into s from public.group_setups where competition_id = comp;
  if s.competition_id is null then return; end if;
  -- (ukuran, lolos, grup, peringkat) -> (babak, nomor pertandingan, tim pertama?)
  for r in select * from (values
    (8,2,'A',1,'Semifinal',1,true), (8,2,'B',2,'Semifinal',1,false), (8,2,'B',1,'Semifinal',2,true), (8,2,'A',2,'Semifinal',2,false),
    (8,1,'A',1,'Final',1,true), (8,1,'B',1,'Final',1,false),
    (16,2,'A',1,'Perempat final',1,true), (16,2,'B',2,'Perempat final',1,false), (16,2,'C',1,'Perempat final',2,true), (16,2,'D',2,'Perempat final',2,false),
    (16,2,'B',1,'Perempat final',3,true), (16,2,'A',2,'Perempat final',3,false), (16,2,'D',1,'Perempat final',4,true), (16,2,'C',2,'Perempat final',4,false),
    (16,1,'A',1,'Semifinal',1,true), (16,1,'B',1,'Semifinal',1,false), (16,1,'C',1,'Semifinal',2,true), (16,1,'D',1,'Semifinal',2,false)
  ) v(ukuran, lolos, grup, posisi, babak, nomor, pertama)
  where v.ukuran = s.team_count and v.lolos = s.qualifiers and v.grup = g loop
    tim := null;
    if private.grup_selesai(comp, g) then
      select count(*) into n from private.klasemen(comp) k where k.grup = g and k.peringkat = r.posisi;
      -- Kalau masih seri total, slot dibiarkan kosong sampai admin memasukkan hasil undian
      if n = 1 then select k.tim into tim from private.klasemen(comp) k where k.grup = g and k.peringkat = r.posisi; end if;
    end if;
    perform private.isi_tim(comp, r.babak, r.nomor, r.pertama, tim);
  end loop;
end $$;

create function private.lolos_otomatis() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.group_name is not null then perform private.isi_lolos(new.competition_id, new.group_name); end if;
  return null;
end $$;
create trigger lolos_otomatis after update of status, home_score, away_score on public.matches
  for each row execute function private.lolos_otomatis();

-- Tim pada pertandingan grup tidak boleh ditukar (kosong karena pendaftaran dihapus tetap boleh)
create function private.jaga_grup() returns trigger language plpgsql set search_path = '' as $$
begin
  if old.group_name is not null then
    new.stage := old.stage;
    if (new.home_id is not null and new.home_id is distinct from old.home_id)
      or (new.away_id is not null and new.away_id is distinct from old.away_id) then
      raise exception 'Tim pada pertandingan grup tidak bisa diganti. Hapus grup lalu buat ulang.';
    end if;
  end if;
  return new;
end $$;
create trigger jaga_grup before update on public.matches for each row execute function private.jaga_grup();

create function private.jaga_hapus_grup() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.group_name is not null and exists (select 1 from public.group_setups where competition_id = old.competition_id) then
    raise exception 'Pertandingan grup tidak bisa dihapus satu per satu. Gunakan Hapus grup.';
  end if;
  return old;
end $$;
create trigger jaga_hapus_grup before delete on public.matches for each row
  when (pg_trigger_depth() = 0) execute function private.jaga_hapus_grup();

-- isi: [{"grup":"A","tim":"uuid"}, ...] tepat 4 tim per grup
create function public.buat_grup(comp uuid, ukuran int, juara3 boolean, isi jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  lolos int; huruf text[] := array['A','B','C','D']; g int; t uuid[]; i int; n int;
begin
  if not private.punya_peran(comp, array['super_admin','event_admin','match_admin']) then raise exception 'Tidak punya akses.'; end if;
  perform pg_advisory_xact_lock(hashtext(comp::text));
  if ukuran not in (8, 16) then raise exception 'Pilih 8 atau 16 tim.'; end if;
  if exists (select 1 from public.group_setups where competition_id = comp)
    or exists (select 1 from public.matches where competition_id = comp and slot is not null) then
    raise exception 'Grup atau bagan sudah ada. Hapus dulu kalau ingin membuat ulang.';
  end if;
  if jsonb_typeof(isi) is distinct from 'array' or jsonb_array_length(isi) <> ukuran
    or (select count(distinct x ->> 'tim') from jsonb_array_elements(isi) x) <> ukuran then
    raise exception 'Isi semua tempat di grup, dan satu tim hanya boleh dipilih sekali.';
  end if;
  if (select count(*) from jsonb_array_elements(isi) x join public.registrations r
      on r.id::text = x ->> 'tim' and r.competition_id = comp and r.status = 'disetujui') <> ukuran then
    raise exception 'Hanya tim yang sudah disetujui yang bisa masuk grup.';
  end if;
  select group_qualifiers into lolos from public.competitions where id = comp;
  insert into public.group_setups values (comp, ukuran, lolos);
  for g in 1..ukuran / 4 loop
    select array_agg((x ->> 'tim')::uuid order by ord) into t
      from jsonb_array_elements(isi) with ordinality e(x, ord) where x ->> 'grup' = huruf[g];
    if cardinality(t) is distinct from 4 then raise exception 'Grup % harus berisi 4 tim.', huruf[g]; end if;
    insert into public.group_teams (competition_id, registration_id, group_name) select comp, unnest(t), huruf[g];
    -- Setiap tim bertemu satu kali, diurutkan per pekan
    foreach i in array array[1,2,3,4,5,6] loop
      insert into public.matches (competition_id, stage, group_name, home_id, away_id)
      values (comp, 'Penyisihan grup / liga', huruf[g],
        t[(array[1,3,1,4,4,2])[i]], t[(array[2,4,3,2,1,3])[i]]);
    end loop;
  end loop;

  -- Bagan gugur kosong; terisi otomatis setelah grup selesai
  if ukuran / 4 * lolos = 8 then
    for n in 1..4 loop insert into public.matches (competition_id, stage, slot) values (comp, 'Perempat final', n); end loop;
  end if;
  if ukuran / 4 * lolos >= 4 then
    for n in 1..2 loop insert into public.matches (competition_id, stage, slot) values (comp, 'Semifinal', n); end loop;
    if juara3 then insert into public.matches (competition_id, stage, slot) values (comp, 'Perebutan juara 3', 1); end if;
  end if;
  insert into public.matches (competition_id, stage, slot) values (comp, 'Final', 1);
  insert into public.audit_logs (actor, action, table_name, row_id, details)
  values (auth.uid(), 'INSERT', 'matches', comp::text, jsonb_build_object('name', 'Buat grup ' || ukuran || ' tim'));
end $$;

create function public.hapus_grup(comp uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.punya_peran(comp, array['super_admin','event_admin','match_admin']) then raise exception 'Tidak punya akses.'; end if;
  delete from public.group_setups where competition_id = comp;
  delete from public.matches where competition_id = comp and (group_name is not null or slot is not null);
  insert into public.audit_logs (actor, action, table_name, row_id, details)
  values (auth.uid(), 'DELETE', 'matches', comp::text, jsonb_build_object('name', 'Hapus grup dan bagan'));
end $$;

-- Hasil undian untuk tim yang seri total
create function public.atur_undian(comp uuid, tim uuid, urutan int) returns void
language plpgsql security definer set search_path = '' as $$
declare g text;
begin
  if not private.punya_peran(comp, array['super_admin','event_admin','match_admin']) then raise exception 'Tidak punya akses.'; end if;
  update public.group_teams set draw_rank = urutan where competition_id = comp and registration_id = tim returning group_name into g;
  if g is null then raise exception 'Tim tidak ada di grup.'; end if;
  perform private.isi_lolos(comp, g);
  insert into public.audit_logs (actor, action, table_name, row_id, details)
  values (auth.uid(), 'UPDATE', 'matches', tim::text, jsonb_build_object('name', 'Hasil undian grup ' || g));
end $$;

create function private.klasemen_json(c public.competitions) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'kompetisi', c.name, 'slug', c.slug, 'grup', k.grup, 'lolos', s.qualifiers, 'selesai', private.grup_selesai(c.id, k.grup),
    'id', k.tim, 'tim', r.team, 'main', k.main, 'menang', k.menang, 'seri', k.seri, 'kalah', k.kalah,
    'gm', k.gm, 'gk', k.gk, 'poin', k.poin, 'peringkat', k.peringkat
  ) order by k.grup, k.peringkat, r.team), '[]'::jsonb)
  from private.klasemen(c.id) k
  join public.group_setups s on s.competition_id = c.id
  join public.registrations r on r.id = k.tim;
$$;

create function public.klasemen_publik() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(x), '[]'::jsonb) from public.competitions c
    cross join lateral jsonb_array_elements(private.klasemen_json(c)) x where c.is_published;
$$;

create function public.data_klasemen(comp uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare c public.competitions;
begin
  if not private.punya_peran(comp, array['super_admin','event_admin','match_admin','score_operator']) then
    raise exception 'Tidak punya akses.';
  end if;
  select * into c from public.competitions where id = comp;
  return private.klasemen_json(c);
end $$;

-- Jadwal publik dan admin ikut membawa nama grup
create or replace function private.laga_json(comp uuid, hanya_terbit boolean) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', m.id, 'kompetisi', c.name, 'slug', c.slug, 'babak', m.stage, 'grup', m.group_name, 'slot', m.slot, 'waktu', m.starts_at, 'status', m.status,
    'id_a', m.home_id, 'id_b', m.away_id, 'tim_a', a.team, 'tim_b', b.team,
    'skor_a', m.home_score, 'skor_b', m.away_score, 'pen_a', m.home_pen, 'pen_b', m.away_pen,
    'gol', (select coalesce(jsonb_agg(jsonb_build_object('sisi', g.side, 'nomor', g.player_number, 'nama', g.player_name, 'jumlah', g.total)
              order by g.side, g.player_number), '[]'::jsonb) from public.goals g where g.match_id = m.id)
  ) order by m.starts_at nulls last,
    array_position(array['Penyisihan grup / liga','32 besar','16 besar','Perempat final','Semifinal','Perebutan juara 3','Final'], m.stage),
    m.group_name, m.slot), '[]'::jsonb)
  from public.matches m
  join public.competitions c on c.id = m.competition_id
  left join public.registrations a on a.id = m.home_id
  left join public.registrations b on b.id = m.away_id
  where (comp is null or m.competition_id = comp) and (not hanya_terbit or c.is_published);
$$;

revoke execute on function public.buat_grup(uuid, int, boolean, jsonb), public.hapus_grup(uuid),
  public.atur_undian(uuid, uuid, int), public.data_klasemen(uuid) from public, anon;
grant execute on function public.buat_grup(uuid, int, boolean, jsonb), public.hapus_grup(uuid),
  public.atur_undian(uuid, uuid, int), public.data_klasemen(uuid) to authenticated;
grant execute on function public.klasemen_publik() to anon, authenticated;
