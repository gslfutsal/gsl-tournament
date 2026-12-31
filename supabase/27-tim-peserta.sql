-- GSL Tournament: daftar Tim Peserta dan sisa slot di halaman turnamen. Jalankan SATU KALI (aman diulang).
-- Publik hanya menerima nama tim, sekolah, kategori, dan jumlah slot terisi. Tanpa data pribadi.
create or replace function public.tim_peserta(comp uuid) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    -- sama dengan hitungan kuota di formulir: yang menunggu verifikasi juga menempati slot
    'terisi', (select count(*) from public.registrations r where r.competition_id = c.id and r.status in ('menunggu','disetujui')),
    'tim', (select coalesce(json_agg(json_build_object('id', r.id, 'tim', r.team, 'sekolah', r.school, 'kategori', k.name) order by k.name nulls first, lower(r.team)), '[]'::json)
            from public.registrations r left join public.categories k on k.id = r.category_id
            where r.competition_id = c.id and r.status = 'disetujui'))
  from public.competitions c where c.id = comp and c.is_published;
$$;
revoke execute on function public.tim_peserta(uuid) from public;
grant execute on function public.tim_peserta(uuid) to anon, authenticated;
