-- GSL Tournament: dokumen PDF. Jalankan SATU KALI setelah 04-fase4.sql.
alter table public.competitions add column rules_pdf_path text;
alter table public.competitions add column lineup_pdf_path text;
update storage.buckets
set allowed_mime_types = array['image/jpeg','image/png','image/webp','application/pdf']
where id = 'media';
