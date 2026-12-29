-- GSL Tournament: pilihan 2 pertandingan per tim di fase grup. Jalankan SATU KALI setelah 17-grup.sql.

alter table public.group_setups add column matches_per_team int not null default 3 check (matches_per_team in (2, 3));

create or replace function private.grup_selesai(comp uuid, g text) returns boolean
language sql stable security definer set search_path = '' as $$
  select count(*) = 2 * (select matches_per_team from public.group_setups where competition_id = comp) from public.matches
    where competition_id = comp and group_name = g and status = 'selesai' and home_id is not null and away_id is not null;
$$;

create or replace function private.klasemen(comp uuid)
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
    (rank() over (partition by x.g order by x.pts desc, x.gm - x.gk desc, x.gm desc, h.hp desc, h.hsg desc, h.hgm desc, x.u asc nulls last))::int
  from dasar x join adil h on h.t = x.t;
$$;

drop function public.buat_grup(uuid, int, boolean, jsonb);
create function public.buat_grup(comp uuid, ukuran int, juara3 boolean, isi jsonb, laga_per_tim int default 3) returns void
language plpgsql security definer set search_path = '' as $$
declare
  lolos int; huruf text[] := array['A','B','C','D']; g int; t uuid[]; i int; n int;
begin
  if not private.punya_peran(comp, array['super_admin','event_admin','match_admin']) then raise exception 'Tidak punya akses.'; end if;
  perform pg_advisory_xact_lock(hashtext(comp::text));
  if laga_per_tim is null or laga_per_tim not in (2, 3) then raise exception 'Pilih 2 atau 3 pertandingan per tim.'; end if;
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
  insert into public.group_setups (competition_id, team_count, qualifiers, matches_per_team) values (comp, ukuran, lolos, laga_per_tim);
  for g in 1..ukuran / 4 loop
    select array_agg((x ->> 'tim')::uuid order by ord) into t
      from jsonb_array_elements(isi) with ordinality e(x, ord) where x ->> 'grup' = huruf[g];
    if cardinality(t) is distinct from 4 then raise exception 'Grup % harus berisi 4 tim.', huruf[g]; end if;
    insert into public.group_teams (competition_id, registration_id, group_name) select comp, unnest(t), huruf[g];
    -- 3 kali: semua saling bertemu. 2 kali: tim 1 tidak bertemu tim 4, tim 2 tidak bertemu tim 3.
    foreach i in array (case when laga_per_tim = 3 then array[1,2,3,4,5,6] else array[1,2,3,4] end) loop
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

revoke execute on function public.buat_grup(uuid, int, boolean, jsonb, int) from public, anon;
grant execute on function public.buat_grup(uuid, int, boolean, jsonb, int) to authenticated;
