import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeAppPath } from "@/lib/security/urls";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = safeAppPath(searchParams.get("next"), "/dashboard");

  if (code) {
    const supabase = await createClient();
    await supabase.auth.exchangeCodeForSession(code);
  }

  return NextResponse.redirect(new URL(next, origin));
}
