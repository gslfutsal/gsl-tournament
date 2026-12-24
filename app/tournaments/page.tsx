import type { Metadata } from "next";
import TournamentList from "@/components/TournamentList";
import { daftarKompetisi } from "@/lib/tournaments";

export const metadata: Metadata = { title: "Turnamen" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const items = await daftarKompetisi();
  return (
    <section className="min-h-[60vh] bg-abu py-14">
      <div className="mx-auto max-w-7xl px-5">
        <h1 className="mb-6 font-judul text-5xl font-extrabold uppercase">Turnamen</h1>
        <TournamentList items={items} />
      </div>
    </section>
  );
}
