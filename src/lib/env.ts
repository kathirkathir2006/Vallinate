/**
 * Server-side environment access.
 * Preserve exact names: SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, OPENAI_API_KEY.
 * Never expose OPENAI_API_KEY or service-role credentials to the browser.
 */

function read(name: string): string | undefined {
  const value = process.env[name];
  if (!value || value.trim() === "") return undefined;
  return value.trim();
}

export const env = {
  supabaseUrl: () => read("SUPABASE_URL"),
  supabasePublishableKey: () => read("SUPABASE_PUBLISHABLE_KEY"),
  openaiApiKey: () => read("OPENAI_API_KEY"),
  appUrl: () => read("APP_URL") ?? read("VERCEL_URL") ?? "http://127.0.0.1:3847",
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
      "Missing SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY. Configure these in Vercel / app secrets.",
    );
  }
  return { url, key };
}
