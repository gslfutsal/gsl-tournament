-- GSL Tournament, Fase 10: CAPTCHA. Jalankan SATU KALI setelah 11-fase9.sql,
-- tepat sebelum mengunggah kode Fase 10.

-- Hanya server website (secret key) yang boleh memulai pendaftaran dan cek status,
-- setelah CAPTCHA lolos. Alamat IP pengunjung diteruskan untuk pembatasan jumlah percobaan.
create function public.mulai_pendaftaran_server(comp uuid, ip text) returns uuid
language plpgsql security definer set search_path = '' as $$
begin
  perform set_config('request.headers', json_build_object('x-forwarded-for', ip)::text, true);
  return public.mulai_pendaftaran(comp);
end $$;

create function public.cek_status_server(nomor text, wa text, ip text) returns json
language plpgsql security definer set search_path = '' as $$
begin
  perform set_config('request.headers', json_build_object('x-forwarded-for', ip)::text, true);
  return public.cek_status(nomor, wa);
end $$;

revoke execute on function public.mulai_pendaftaran(uuid), public.cek_status(text, text),
  public.mulai_pendaftaran_server(uuid, text), public.cek_status_server(text, text, text)
  from public, anon, authenticated;
grant execute on function public.mulai_pendaftaran_server(uuid, text), public.cek_status_server(text, text, text)
  to service_role;

alter table private.batas enable row level security;
