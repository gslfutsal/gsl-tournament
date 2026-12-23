import type { Metadata } from "next";
import TournamentList from "@/components/TournamentList";

export const metadata: Metadata = { title: "Turnamen" };

export default function Page() {
  return (
    <section className="min-h-[60vh] bg-abu py-14">
      <div className="mx-auto max-w-7xl px-5">
        <h1 className="mb-6 font-judul text-5xl font-extrabold uppercase">Turnamen</h1>
        <TournamentList />
      </div>
    </section>
  );
}
