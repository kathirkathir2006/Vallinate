"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireSession } from "@/lib/auth/session";

export type InitResult = { error?: string; success?: string };

/**
 * Idempotent: creates Vallinate org + KitchenIQ project for the first owner,
 * or returns existing membership. Never duplicates org/project.
 */
export async function initialiseOwnerWorkspace(
  options?: { redirectTo?: string },
): Promise<InitResult> {
  try {
    await requireSession();
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("ensure_owner_workspace");
    if (error) return { error: error.message };

    revalidatePath("/dashboard");
    revalidatePath("/documents");
    revalidatePath("/memory");
    revalidatePath("/library");
    revalidatePath("/architecture");
    revalidatePath("/decisions");
    revalidatePath("/experiments");
    revalidatePath("/tasks");
    revalidatePath("/team");
    revalidatePath("/settings");
    revalidatePath("/assistant");
    revalidatePath("/prompts");

    if (options?.redirectTo) {
      redirect(options.redirectTo);
    }
    return {
      success: `Workspace ready (${String((data as { project_id?: string })?.project_id ?? "ok")})`,
    };
  } catch (e) {
    // Next.js redirect throws; rethrow
    if (e && typeof e === "object" && "digest" in e) throw e;
    return { error: e instanceof Error ? e.message : "Initialisation failed." };
  }
}

export async function initialiseOwnerWorkspaceAction(): Promise<void> {
  const result = await initialiseOwnerWorkspace({ redirectTo: "/dashboard" });
  if (result.error) throw new Error(result.error);
}
