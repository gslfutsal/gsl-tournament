/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { urlMedia } from "@/lib/format";
import { tanggalBerita, type Berita } from "@/lib/konten";

export default function KartuBerita({ b }: { b: Berita }) {
  return (
    <li className="overflow-hidden rounded-lg border border-gray-200 bg-white">
      <Link href={`/berita/${b.id}`} className="block hover:text-merah">
        {b.cover_path && <img src={urlMedia(b.cover_path)!} alt="" className="aspect-[16/9] w-full object-cover" />}
        <div className="p-4">
          <p className="text-sm text-gray-600">{tanggalBerita(b.published_at ?? b.created_at)}</p>
          <h3 className="mt-1 text-xl font-bold">{b.title}</h3>
        </div>
      </Link>
    </li>
  );
}
