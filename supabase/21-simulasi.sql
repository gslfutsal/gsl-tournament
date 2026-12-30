-- GSL Tournament: mode simulasi khusus Super Admin. Jalankan SATU KALI setelah 20-kartu.sql.

alter table public.competitions add column is_simulation boolean not null default false;
-- Simulasi tidak akan pernah bisa diterbitkan ke publik
alter table public.competitions add constraint simulasi_tidak_terbit check (not (is_simulation and is_published));

create function private.simulasi(comp uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select is_simulation from public.competitions where id = comp), false);
$$;

-- Kompetisi simulasi hanya terlihat oleh Super Admin
create policy "simulasi khusus super admin" on public.competitions as restrictive for all to anon, authenticated
  using (not is_simulation or private.is_super_admin())
  with check (not is_simulation or private.is_super_admin());
-- Tim simulasi tidak ikut di daftar pendaftaran, Excel, dan angka dashboard
create policy "sembunyikan tim simulasi" on public.registrations as restrictive for select to authenticated
  using (not private.simulasi(competition_id));

create function public.buat_simulasi(nama text, tim text[], lolos int) returns uuid
language plpgsql security definer set search_path = '' as $$
declare comp uuid; kode text := substr(replace(gen_random_uuid()::text, '-', ''), 1, 8); t text; reg uuid; i int := 0; n int;
begin
  if not private.is_super_admin() then raise exception 'Hanya Super Admin.'; end if;
  select array_agg(x order by ord) into tim
    from (select left(btrim(x), 60) x, ord from unnest(tim) with ordinality u(x, ord)) b where x <> '';
  if coalesce(cardinality(tim), 0) not between 4 and 32 then raise exception 'Isi 4 sampai 32 nama tim, satu baris satu tim.'; end if;
  if (select count(distinct lower(x)) from unnest(tim) x) <> cardinality(tim) then raise exception 'Ada nama tim yang sama.'; end if;
  if lolos is null or lolos not in (1, 2) then raise exception 'Pilih 1 atau 2 tim lolos.'; end if;
  insert into public.competitions (slug, name, is_simulation, group_qualifiers, match_format)
  values ('simulasi-' || kode, 'SIMULASI · ' || coalesce(nullif(left(btrim(nama), 60), ''), 'Percobaan'), true, lolos, 'Grup dilanjutkan knockout')
  returning id into comp;
  foreach t in array tim loop
    i := i + 1;
    insert into public.registrations (competition_id, reg_no, school, team, manager_name, manager_wa, manager_email, status, payment_status, submitted_at)
    values (comp, 'SIM-' || kode || '-' || i, '(simulasi)', t, 'Simulasi', '-', '-', 'disetujui', 'gratis', now())
    returning id into reg;
    -- 10 pemain tiruan supaya pencetak gol dan top skor bisa dicoba
    for n in 1..10 loop
      insert into public.players (registration_id, idx, name, birth_place, birth_date, position, number)
      values (reg, n, 'Pemain ' || n || ' ' || t, '-', date '2000-01-01', case when n = 1 then 'Kiper' else 'Pemain' end, n);
    end loop;
  end loop;
  return comp;
end $$;

-- Mengisi skor acak untuk semua laga yang timnya sudah lengkap (satu babak setiap kali dipanggil)
create function public.acak_skor(comp uuid) returns int
language plpgsql security definer set search_path = '' as $$
declare m record; a int; b int; pa int; pb int; gol jsonb; jumlah int := 0;
begin
  if not private.is_super_admin() or not private.simulasi(comp) then raise exception 'Hanya untuk simulasi oleh Super Admin.'; end if;
  for m in select id, stage from public.matches
    where competition_id = comp and status <> 'selesai' and home_id is not null and away_id is not null
    order by stage, slot, id
  loop
    a := floor(random() * 5); b := floor(random() * 5); pa := null; pb := null;
    if a = b and m.stage <> 'Penyisihan grup / liga' then
      pa := 3 + floor(random() * 3); pb := case when pa = 3 then 4 else pa - 1 end;
    end if;
    -- Gol dibagikan ke pemain nomor 2 sampai 10
    select coalesce(jsonb_agg(jsonb_build_object('sisi', sisi, 'nomor', nomor, 'jumlah', n)), '[]'::jsonb) into gol from (
      select sisi, nomor, count(*) n from (
        select 'a' sisi, 2 + floor(random() * 9)::int nomor from generate_series(1, a)
        union all
        select 'b', 2 + floor(random() * 9)::int from generate_series(1, b)
      ) x group by sisi, nomor) y;
    perform public.isi_hasil_kartu(m.id, 'selesai', a, b, pa, pb, gol,
      floor(random() * 3)::int, (random() < 0.08)::int, floor(random() * 3)::int, (random() < 0.08)::int);
    jumlah := jumlah + 1;
  end loop;
  return jumlah;
end $$;

create function public.hapus_simulasi(comp uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_super_admin() or not private.simulasi(comp) then raise exception 'Hanya untuk simulasi oleh Super Admin.'; end if;
  delete from public.group_setups where competition_id = comp;
  delete from public.matches where competition_id = comp;
  delete from public.registrations where competition_id = comp;
  delete from public.competitions where id = comp;
end $$;

revoke execute on function public.buat_simulasi(text, text[], int), public.acak_skor(uuid), public.hapus_simulasi(uuid) from public, anon;
grant execute on function public.buat_simulasi(text, text[], int), public.acak_skor(uuid), public.hapus_simulasi(uuid) to authenticated;
