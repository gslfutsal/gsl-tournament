-- GSL Tournament: judul dan teks beranda bisa diubah. Jalankan SATU KALI setelah 17-grup.sql.
alter table public.site_settings
  add column hero_title text check (length(hero_title) <= 80),
  add column hero_subtitle text check (length(hero_subtitle) <= 160);
