"use client";

import Script from "next/script";
import { useCallback, useEffect, useRef, useState } from "react";

type Turnstile = {
  render: (el: HTMLElement, opsi: Record<string, unknown>) => string;
  remove: (id: string) => void;
};
const ambil = () => (window as unknown as { turnstile?: Turnstile }).turnstile;

// Ganti nilai "key" komponen ini untuk meminta token baru (token hanya sekali pakai).
export default function Captcha({ onToken }: { onToken: (t: string) => void }) {
  const kotak = useRef<HTMLDivElement>(null);
  const [siap, setSiap] = useState(false);
  const situs = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const tandai = useCallback(() => setSiap(true), []);

  useEffect(() => {
    const t = ambil();
    if (!siap || !t || !kotak.current || !situs) return;
    const id = t.render(kotak.current, {
      sitekey: situs,
      callback: onToken,
      "expired-callback": () => onToken(""),
      "error-callback": () => onToken(""),
    });
    return () => t.remove(id);
  }, [siap, situs, onToken]);

  if (!situs) return <p className="font-semibold text-merah">CAPTCHA belum dikonfigurasi.</p>;
  return (
    <>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" onReady={tandai} />
      <div ref={kotak} />
    </>
  );
}
