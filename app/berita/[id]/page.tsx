/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { notFound } from "next/navigation";
import { urlMedia } from "@/lib/format";
import { satuBerita, tanggalBerita } from "@/lib/konten";
import { bagikan } from "@/lib/bagikan";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  const b = await satuBerita((await params).id);
  if (!b) return { title: "Berita" };
  return { title: b.title, ...bagikan(b.title, b.body.replace(/\s+/g, " ").slice(0, 150), `/berita/${b.id}`, urlMedia(b.cover_path)) };
}

export default async function Page({ params }: Props) {
  const b = await satuBerita((await params).id);
  if (!b) notFound();
  return (
    <article className="mx-auto min-h-[60vh] max-w-3xl px-5 py-14">
      <Link href="/berita" className="font-semibold text-merah">← Semua berita</Link>
      <h1 className="mt-3 font-judul text-5xl font-extrabold uppercase leading-none">{b.title}</h1>
      <p className="mt-3 text-gray-600">{tanggalBerita(b.published_at ?? b.created_at)}</p>
      {b.cover_path && <img src={urlMedia(b.cover_path)!} alt="" className="mt-6 w-full rounded-lg" />}
      <p className="mt-6 whitespace-pre-line break-words text-lg">{b.body}</p>
    </article>
  );
}
