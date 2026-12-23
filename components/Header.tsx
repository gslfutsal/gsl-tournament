import Link from "next/link";
import Logo from "./Logo";
import Nav from "./Nav";
import { site } from "@/lib/data";

export default function Header() {
  return (
    <header className="border-t-6 border-b border-t-merah border-b-gray-200">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4">
        <Link href="/" className="flex items-center gap-3">
          <Logo />
          <span>
            <span className="block font-judul text-2xl font-extrabold leading-none uppercase">{site.nama}</span>
            <span className="block text-xs text-gray-600">{site.organisasi}</span>
          </span>
        </Link>
        <Nav />
      </div>
    </header>
  );
}
