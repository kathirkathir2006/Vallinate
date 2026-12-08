/**
 * Server-side environment access.
 * Preserve exact names: SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, OPENAI_API_KEY.
 * Never expose OPENAI_API_KEY or service-role credentials to the browser.
 */

function read(name: string): string | undefined {
  const value = process.env[name];
  if (!value || value.trim() === "") return undefined;
  return value.trim().replace(/^["']|["']$/g, "");
}

/** Accept full URL, host, or project ref; always return https://…supabase.co when possible. */
function normalizeSupabaseUrl(raw: string): string | undefined {
  let value = raw.trim().replace(/^["']|["']$/g, "");
  if (!value || value === "[SENSITIVE]") return undefined;

  if (!/^https?:\/\//i.test(value)) {
    value = value.replace(/^\/+/, "");
    if (/^[a-z0-9-]+$/i.test(value)) {
      value = `https://${value}.supabase.co`;
    } else if (value.includes("supabase.co")) {
      value = `https://${value}`;
    } else {
      return undefined;
    }
  }

  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return undefined;
    return parsed.toString().replace(/\/$/, "");
  } catch {
    return undefined;
  }
}

export const env = {
  supabaseUrl: () => {
    const raw = read("SUPABASE_URL");
    return raw ? normalizeSupabaseUrl(raw) : undefined;
  },
  supabasePublishableKey: () => read("SUPABASE_PUBLISHABLE_KEY"),
  openaiApiKey: () => read("OPENAI_API_KEY"),
  appUrl: () => {
    const explicit = read("APP_URL");
    if (explicit) return explicit.replace(/\/$/, "");
    const vercel = read("VERCEL_URL");
    if (vercel) return `https://${vercel.replace(/^https?:\/\//, "")}`.replace(/\/$/, "");
    return "http://127.0.0.1:3847";
  },
};

export function hasSupabaseConfig(): boolean {
  return Boolean(env.supabaseUrl() && env.supabasePublishableKey());
}

export function hasOpenAIConfig(): boolean {
  return Boolean(env.openaiApiKey());
}

export function requireSupabaseConfig(): {
  url: string;
  key: string;
} {
  const url = env.supabaseUrl();
  const key = env.supabasePublishableKey();
  if (!url || !key) {
    throw new Error(
      "Missing or invalid SUPABASE_URL / SUPABASE_PUBLISHABLE_KEY. SUPABASE_URL must be https://<project-ref>.supabase.co",
    );
  }
  return { url, key };
}
