import { redirect } from "next/navigation";

// Portal manajer tidak dipakai lagi: perubahan data tim dilakukan admin dari dashboard.
export default function Page() {
  redirect("/");
}
