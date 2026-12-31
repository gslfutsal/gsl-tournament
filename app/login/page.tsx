import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient, supabaseSiap } from "@/lib/supabase/server";
import { masuk } from "./actions";

export const metadata: Metadata = { title: "Masuk" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ gagal?: string }> }) {
  const { gagal } = await searchParams;

  if (supabaseSiap) {
    const supabase = await createClient();
    const { data } = await supabase.auth.getClaims();
    if (data?.claims) redirect("/admin");
  }

  const input = "rounded border border-gray-300 px-4 py-3";

  return (
    <section className="mx-auto min-h-[60vh] max-w-md px-5 py-16">
      <h1 className="font-judul text-5xl font-extrabold uppercase">Masuk</h1>
      {!supabaseSiap ? (
        <p className="mt-6">Login belum aktif: pengaturan Supabase di Vercel belum lengkap.</p>
      ) : (
        <form action={masuk} className="mt-8 flex flex-col gap-2">
          {gagal && (
            <p role="alert" className="mb-2 rounded border border-merah p-3 text-merah">
              Email atau kata sandi salah.
            </p>
          )}
          <label htmlFor="email" className="font-semibold">Email</label>
          <input id="email" name="email" type="email" autoComplete="email" required className={input} />
          <label htmlFor="password" className="mt-3 font-semibold">Kata sandi</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required className={input} />
          <button type="submit" className="mt-5 rounded bg-merah px-6 py-3 font-bold text-white hover:bg-merah-tua">
            Masuk
          </button>
        </form>
      )}
    </section>
  );
}
