/** Allow only same-app relative paths for post-auth redirects. */
export function safeAppPath(next: string | null | undefined, fallback = "/dashboard"): string {
  if (!next) return fallback;
  const value = next.trim();
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return fallback;
  }
  if (value.includes("://") || value.includes("@")) {
    return fallback;
  }
  return value;
}

/** Allow only http(s) URLs for stored document provenance links. */
export function safeExternalHttpUrl(raw: string | null | undefined): string | null {
  const value = (raw ?? "").trim();
  if (!value) return null;
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error("Invalid URL.");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Only http(s) URLs are allowed.");
  }
  return parsed.toString();
}

export function sanitizeHref(raw: string | null | undefined): string | null {
  try {
    return safeExternalHttpUrl(raw);
  } catch {
    return null;
  }
}
