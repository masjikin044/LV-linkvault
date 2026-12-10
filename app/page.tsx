import { redirect } from "next/navigation";
import { requireUser, homeFor } from "@/lib/auth/guards";

export default async function Home() {
  const p = await requireUser();
  redirect(homeFor(p.role));
}
