import { NextResponse } from "next/server";
import { hasOpenAIConfig, hasSupabaseConfig } from "@/lib/env";

export async function GET() {
  return NextResponse.json({
    ok: true,
    supabase: hasSupabaseConfig(),
    openai: hasOpenAIConfig(),
  });
}
