import Link from "next/link";
import Logo from "./Logo";
import Nav from "./Nav";
import { site } from "@/lib/data";

export default function Header() {
  return (
    <header className="tanpa-cetak sticky top-0 z-40 border-b-4 border-emas bg-white text-tinta lg:bg-[#1b1214] lg:text-white">
      <div className="relative mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 lg:px-5">
        <Link href="/" className="mr-auto flex min-w-0 items-center gap-3">
          {/* alas putih agar logo resmi tetap terbaca di latar gelap */}
          <span className="rounded-lg bg-white empty:hidden lg:p-1"><Logo /></span>
          <span className="min-w-0">
            <span className="block truncate font-judul text-xl font-extrabold uppercase leading-none lg:text-2xl">{site.nama}</span>
            <span className="hidden text-xs opacity-75 xl:block">{site.organisasi}</span>
          </span>
        </Link>
        <Nav />
      </div>
    </header>
  );
}
