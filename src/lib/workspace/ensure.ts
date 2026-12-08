import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { SessionContext } from "@/lib/auth/session";
import { getSessionContext } from "@/lib/auth/session";

/**
 * If the signed-in user has no project yet, attempt idempotent workspace bootstrap.
 * Returns an updated session (or the original if bootstrap is not possible).
 */
export async function ensureWorkspaceOrSession(
  session: SessionContext,
): Promise<SessionContext> {
  if (session.project) return session;
  if (!session.dbReady) return session;

  try {
    const supabase = await createClient();
    const { error } = await supabase.rpc("ensure_owner_workspace");
    if (error) return session;
    const refreshed = await getSessionContext();
    return refreshed ?? session;
  } catch {
    return session;
  }
}

export async function requireProjectSession(session: SessionContext): Promise<SessionContext> {
  const next = await ensureWorkspaceOrSession(session);
  if (next.project) return next;
  return next;
}

export function redirectToInitIfNeeded(session: SessionContext, path = "/dashboard") {
  if (!session.project) {
    redirect(`${path}?init=1`);
  }
}
