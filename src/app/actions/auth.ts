"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/env";
import { safeAppPath } from "@/lib/security/urls";

export type AuthState = { error?: string; success?: string };

export async function signIn(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  try {
    if (!hasSupabaseConfig()) {
      return {
        error: "Supabase is not configured. Bind SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY.",
      };
    }
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    if (!email || !password) return { error: "Email and password are required." };

    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: error.message };

    // Prefer client navigation after success — more reliable on hosted runtimes.
    return { success: "signed_in" };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Sign in failed." };
  }
}

/** Public self-service registration is disabled. Accounts are owner-provisioned only. */
export async function signUpWithInvite(
  _prev: AuthState,
  _formData: FormData,
): Promise<AuthState> {
  return {
    error:
      "Self-service signup is disabled. The Vallinate owner creates the two accounts in Supabase, then you sign in and accept an invitation.",
  };
}

export async function acceptPendingInvitation(formData: FormData): Promise<void> {
  if (!hasSupabaseConfig()) throw new Error("Supabase is not configured.");
  const invitationId = String(formData.get("invitation_id") ?? "").trim();
  if (!invitationId) throw new Error("Invitation ID is required.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("accept_invitation", {
    p_invitation_id: invitationId,
  });
  if (error) throw new Error(error.message);
  redirect("/dashboard");
}

export async function requestPasswordReset(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  try {
    if (!hasSupabaseConfig()) {
      return { error: "Supabase is not configured." };
    }
    const email = String(formData.get("email") ?? "").trim();
    if (!email) return { error: "Email is required." };

    const supabase = await createClient();
    const origin =
      process.env.APP_URL ??
      (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://127.0.0.1:3847");
    const next = safeAppPath("/settings");
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
    });
    if (error) return { error: error.message };
    return { success: "If that email exists, a reset link has been sent." };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Reset failed." };
  }
}

export async function signOut() {
  if (!hasSupabaseConfig()) redirect("/login");
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
