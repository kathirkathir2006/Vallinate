import { redirect } from "next/navigation";
import { hasSupabaseConfig } from "@/lib/env";
import { getSessionContext } from "@/lib/auth/session";

export default async function HomePage() {
  if (!hasSupabaseConfig()) {
    // Prefer the branded login surface over a credentials dump for first paint / preview.
    redirect("/login");
  }
  const session = await getSessionContext();
  redirect(session ? "/dashboard" : "/login");
}
