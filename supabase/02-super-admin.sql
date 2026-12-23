-- Ganti EMAIL_ANDA dengan email akun yang Anda buat di Authentication > Users, lalu Run.
insert into public.user_roles (user_id, role)
select id, 'super_admin' from auth.users where lower(email) = lower('EMAIL_ANDA')
on conflict do nothing;

-- Hasilnya harus satu baris. Kalau kosong, email yang ditulis belum cocok.
select u.email, r.role from public.user_roles r join auth.users u on u.id = r.user_id;
