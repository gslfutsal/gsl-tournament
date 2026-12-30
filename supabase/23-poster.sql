-- GSL Tournament: pengaturan poster. Jalankan SATU KALI. Aman dijalankan walau 22-sponsor-support.sql sudah atau belum dijalankan.
alter table public.sponsors add column if not exists kind text not null default 'sponsor';
alter table public.sponsors drop constraint if exists sponsors_kind_check;
alter table public.sponsors add constraint sponsors_kind_check check (kind in ('sponsor','support','media'));

alter table public.competitions
  add column if not exists poster_bg_path text,
  add column if not exists poster_light_text boolean not null default false,
  add column if not exists poster_sponsor_ids uuid[] not null default '{}'; -- kosong berarti semua logo tampil
