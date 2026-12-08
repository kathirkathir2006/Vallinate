import Link from "next/link";
import { hasOpenAIConfig, hasSupabaseConfig } from "@/lib/env";
import { APP_TITLE } from "@/lib/nav";

export default function SetupPage() {
  const supabaseOk = hasSupabaseConfig();
  const openaiOk = hasOpenAIConfig();

  if (supabaseOk) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-6 py-16">
        <p className="text-xs uppercase tracking-[0.2em] text-[#00fff6]">Vallinate</p>
        <h1 className="font-heading mt-2 text-3xl font-semibold text-white">{APP_TITLE}</h1>
        <p className="mt-3 text-muted-foreground">
          Supabase credentials are configured. Continue to sign in.
        </p>
        <Link
          href="/login"
          className="mt-6 inline-flex w-fit rounded-lg bg-[#00fff6] px-4 py-2 text-sm font-medium text-[#0a0f2c]"
        >
          Continue to login
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-2xl flex-col justify-center px-6 py-16">
      <p className="text-xs uppercase tracking-[0.2em] text-[#00fff6]">Vallinate</p>
      <h1 className="font-heading mt-2 text-3xl font-semibold text-white">{APP_TITLE}</h1>
      <p className="mt-3 text-muted-foreground">
        This cloud preview VM cannot read your bound secrets. The published app receives them after
        you confirm publish. No service-role key is required.
      </p>
      <div className="panel mt-8 space-y-3 p-5">
        <StatusRow ok={supabaseOk} label="SUPABASE_URL + SUPABASE_PUBLISHABLE_KEY" />
        <StatusRow ok={openaiOk} label="OPENAI_API_KEY (AI assistant)" />
      </div>
      <div className="mt-6 flex gap-3">
        <Link
          href="/login"
          className="rounded-lg bg-[#00fff6] px-4 py-2 text-sm font-medium text-[#0a0f2c]"
        >
          Open login UI
        </Link>
      </div>
    </div>
  );
}

function StatusRow({ ok, label }: { ok: boolean; label: string }) {
  return (
    <div className="flex items-center justify-between gap-4 text-sm">
      <span className="text-white">{label}</span>
      <span className={ok ? "text-emerald-300" : "text-amber-300"}>
        {ok ? "Configured" : "Not loaded here"}
      </span>
    </div>
  );
}
