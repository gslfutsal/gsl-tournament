-- GSL Tournament: kartu sebagai penentu lolos grup (kuning 1, merah 3, paling sedikit di atas).
-- Jalankan SATU KALI setelah 19-grup-2-laga.sql.

alter table public.matches
  add column home_yellow int not null default 0 check (home_yellow between 0 and 99),
  add column home_red int not null default 0 check (home_red between 0 and 99),
  add column away_yellow int not null default 0 check (away_yellow between 0 and 99),
  add column away_red int not null default 0 check (away_red between 0 and 99);

-- Urutan: poin, selisih gol, jumlah gol, head to head, kartu, lalu hasil undian
drop function private.klasemen(uuid);
create function private.klasemen(comp uuid)
returns table (grup text, tim uuid, main int, menang int, seri int, kalah int, gm int, gk int, poin int, peringkat int, kartu int)
language sql stable security definer set search_path = '' as $$
  with laga as (
    select group_name g, home_id t, away_id lawan, home_score a, away_score b, home_yellow + 3 * home_red kp from public.matches
      where competition_id = comp and group_name is not null and status = 'selesai'
    union all
    select group_name, away_id, home_id, away_score, home_score, away_yellow + 3 * away_red from public.matches
      where competition_id = comp and group_name is not null and status = 'selesai'
  ), dasar as (
    select gt.group_name g, gt.registration_id t, gt.draw_rank u,
      count(l.t)::int main,
      (count(*) filter (where l.a > l.b))::int w,
      (count(*) filter (where l.a = l.b))::int d,
      (count(*) filter (where l.a < l.b))::int k,
      coalesce(sum(l.a), 0)::int gm, coalesce(sum(l.b), 0)::int gk,
      (3 * count(*) filter (where l.a > l.b) + count(*) filter (where l.a = l.b))::int pts,
      coalesce(sum(l.kp), 0)::int kartu
    from public.group_teams gt left join laga l on l.g = gt.group_name and l.t = gt.registration_id
    where gt.competition_id = comp
    group by gt.group_name, gt.registration_id, gt.draw_rank
  ), h2h as (
    select x.g, x.t, x.pts, x.gm - x.gk sg, x.gm,
      count(distinct l.lawan) = count(distinct y.t) lengkap,
      coalesce(sum(case when l.a > l.b then 3 when l.a = l.b then 1 else 0 end), 0) hp,
      coalesce(sum(l.a - l.b), 0) hsg,
      coalesce(sum(l.a), 0) hgm
    from dasar x
    left join dasar y on y.g = x.g and y.t <> x.t and y.pts = x.pts and y.gm - y.gk = x.gm - x.gk and y.gm = x.gm
    left join laga l on l.t = x.t and l.lawan = y.t
    group by x.g, x.t, x.pts, x.gm, x.gk
  ), adil as (
    -- Head to head hanya dipakai kalau semua tim yang seri sudah saling bertemu
    select h.t, case when c.ok then h.hp else 0 end hp, case when c.ok then h.hsg else 0 end hsg, case when c.ok then h.hgm else 0 end hgm
    from h2h h join (select g, pts, sg, gm, bool_and(lengkap) ok from h2h group by g, pts, sg, gm) c using (g, pts, sg, gm)
  )
  select x.g, x.t, x.main, x.w, x.d, x.k, x.gm, x.gk, x.pts,
    (rank() over (partition by x.g order by x.pts desc, x.gm - x.gk desc, x.gm desc, h.hp desc, h.hsg desc, h.hgm desc, x.kartu asc, x.u asc nulls last))::int,
    x.kartu
  from dasar x join adil h on h.t = x.t;
$$;

create or replace function private.klasemen_json(c public.competitions) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'kompetisi', c.name, 'slug', c.slug, 'grup', k.grup, 'lolos', s.qualifiers, 'selesai', private.grup_selesai(c.id, k.grup),
    'id', k.tim, 'tim', r.team, 'main', k.main, 'menang', k.menang, 'seri', k.seri, 'kalah', k.kalah,
    'gm', k.gm, 'gk', k.gk, 'poin', k.poin, 'peringkat', k.peringkat, 'kartu', k.kartu
  ) order by k.grup, k.peringkat, r.team), '[]'::jsonb)
  from private.klasemen(c.id) k
  join public.group_setups s on s.competition_id = c.id
  join public.registrations r on r.id = k.tim;
$$;

create or replace function private.laga_json(comp uuid, hanya_terbit boolean) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', m.id, 'kompetisi', c.name, 'slug', c.slug, 'babak', m.stage, 'grup', m.group_name, 'slot', m.slot, 'waktu', m.starts_at, 'status', m.status,
    'id_a', m.home_id, 'id_b', m.away_id, 'tim_a', a.team, 'tim_b', b.team,
    'skor_a', m.home_score, 'skor_b', m.away_score, 'pen_a', m.home_pen, 'pen_b', m.away_pen,
    'kk_a', m.home_yellow, 'km_a', m.home_red, 'kk_b', m.away_yellow, 'km_b', m.away_red,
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

-- Skor dan kartu disimpan sekaligus. Kartu ditulis dulu supaya klasemen langsung dihitung dengan benar;
-- kalau isi_hasil menolak, kartu ikut batal.
create function public.isi_hasil_kartu(laga uuid, kondisi text, a int, b int, pa int, pb int, gol jsonb,
  kk_a int, km_a int, kk_b int, km_b int) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.matches;
begin
  select * into m from public.matches where id = laga for update;
  if m.id is null or not private.punya_peran(m.competition_id, array['super_admin','event_admin','match_admin','score_operator']) then
    raise exception 'Tidak punya akses.';
  end if;
  if kondisi = 'terjadwal' then kk_a := 0; km_a := 0; kk_b := 0; km_b := 0; end if;
  update public.matches set home_yellow = coalesce(kk_a, 0), home_red = coalesce(km_a, 0),
    away_yellow = coalesce(kk_b, 0), away_red = coalesce(km_b, 0) where id = laga;
  perform public.isi_hasil(laga, kondisi, a, b, pa, pb, gol);
end $$;
revoke execute on function public.isi_hasil_kartu(uuid, text, int, int, int, int, jsonb, int, int, int, int) from public, anon;
grant execute on function public.isi_hasil_kartu(uuid, text, int, int, int, int, jsonb, int, int, int, int) to authenticated;
