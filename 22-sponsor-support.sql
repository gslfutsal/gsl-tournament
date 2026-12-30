-- GSL Tournament: poster. Jenis logo (Sponsor/Support) dan pengaturan poster tiap kompetisi. Jalankan SATU KALI.
alter table public.sponsors add column kind text not null default 'sponsor' check (kind in ('sponsor','support'));

alter table public.competitions
  add column poster_bg_path text,
  add column poster_light_text boolean not null default false,
  add column poster_sponsor_ids uuid[] not null default '{}'; -- kosong berarti semua logo tampil
