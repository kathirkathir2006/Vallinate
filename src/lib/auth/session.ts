import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/env";
import type { OrgRole } from "@/lib/auth/permissions";

export type SessionContext = {
  user: { id: string; email?: string };
  profile: {
    id: string;
    full_name: string | null;
    email: string | null;
    avatar_url: string | null;
  } | null;
  organisation: {
    id: string;
    name: string;
    slug: string;
  } | null;
  project: {
    id: string;
    name: string;
    slug: string;
    phase: string | null;
    current_focus: string | null;
  } | null;
  role: OrgRole | null;
  dbReady: boolean;
};

export async function getSessionContext(): Promise<SessionContext | null> {
  if (!hasSupabaseConfig()) return null;

  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();
    if (userError || !user) return null;

    const base: SessionContext = {
      user: { id: user.id, email: user.email },
      profile: null,
      organisation: null,
      project: null,
      role: null,
      dbReady: true,
    };

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id, full_name, email, avatar_url")
      .eq("id", user.id)
      .is("deleted_at", null)
      .maybeSingle();

    if (profileError) {
      // Tables not migrated yet — still allow authenticated shell.
      return { ...base, dbReady: false };
    }
    base.profile = profile ?? {
      id: user.id,
      full_name: null,
      email: user.email ?? null,
      avatar_url: null,
    };

    const { data: membership, error: memberError } = await supabase
      .from("organisation_members")
      .select("role, organisation_id, organisations(id, name, slug)")
      .eq("user_id", user.id)
      .eq("active", true)
      .is("deleted_at", null)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (memberError) {
      return { ...base, dbReady: false };
    }

    const orgRaw = membership?.organisations as
      | { id: string; name: string; slug: string }
      | { id: string; name: string; slug: string }[]
      | null
      | undefined;
    const organisation = Array.isArray(orgRaw) ? orgRaw[0] ?? null : orgRaw ?? null;
    base.organisation = organisation;
    base.role = (membership?.role as OrgRole | undefined) ?? null;

    if (organisation) {
      const { data: projects, error: projectError } = await supabase
        .from("projects")
        .select("id, name, slug, phase, current_focus")
        .eq("organisation_id", organisation.id)
        .is("deleted_at", null)
        .order("created_at", { ascending: true })
        .limit(1);
      if (projectError) {
        return { ...base, dbReady: false };
      }
      base.project = projects?.[0] ?? null;
    }

    return base;
  } catch {
    return null;
  }
}

export async function requireSession(): Promise<SessionContext> {
  const session = await getSessionContext();
  if (!session) {
    const { redirect } = await import("next/navigation");
    redirect("/login");
    throw new Error("Authentication required");
  }
  return session;
}
