"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireSession } from "@/lib/auth/session";
import {
  canApproveDecisions,
  canInvite,
  canManageTeam,
  canWriteKnowledge,
  isReadOnly,
  type OrgRole,
} from "@/lib/auth/permissions";
import { writeAuditLog } from "@/lib/audit";

export type ActionResult = { error?: string; success?: string; id?: string };

async function guardWrite() {
  const session = await requireSession();
  if (isReadOnly(session.role)) {
    throw new Error("Viewer role is read-only.");
  }
  if (!session.project) {
    throw new Error("No project membership. Claim owner access or accept an invitation.");
  }
  return session;
}

function fail(message: string): never {
  throw new Error(message);
}

export async function createKnowledgeRecord(formData: FormData): Promise<void> {
  const session = await guardWrite();
  if (!canWriteKnowledge(session.role)) fail("Insufficient permissions.");
  const supabase = await createClient();
  const title = String(formData.get("title") ?? "").trim();
  if (!title) fail("Title is required.");
  const { data, error } = await supabase
    .from("knowledge_records")
    .insert({
      project_id: session.project!.id,
      title,
      summary: String(formData.get("summary") ?? "") || null,
      body: String(formData.get("body") ?? "") || null,
      status: String(formData.get("status") ?? "proposed"),
      project_area: String(formData.get("project_area") ?? "") || null,
      author_name: String(formData.get("author_name") ?? "") || null,
      tags: String(formData.get("tags") ?? "")
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      created_by: session.user.id,
    })
    .select("id")
    .single();
  if (error) fail(error.message);
  await writeAuditLog(supabase, {
    organisationId: session.organisation?.id,
    projectId: session.project!.id,
    actorId: session.user.id,
    action: "knowledge.create",
    entityType: "knowledge_records",
    entityId: data.id,
  });
  revalidatePath("/memory");
  revalidatePath("/dashboard");
}

export async function createDecision(formData: FormData): Promise<void> {
  const session = await guardWrite();
  const supabase = await createClient();
  const title = String(formData.get("title") ?? "").trim();
  if (!title) fail("Title is required.");
  const { data, error } = await supabase
    .from("decisions")
    .insert({
      project_id: session.project!.id,
      title,
      description: String(formData.get("description") ?? "") || null,
      rationale: String(formData.get("rationale") ?? "") || null,
      alternatives: String(formData.get("alternatives") ?? "") || null,
      evidence: String(formData.get("evidence") ?? "") || null,
      status: String(formData.get("status") ?? "proposed"),
      decision_code: String(formData.get("decision_code") ?? "") || null,
      owner_id: session.user.id,
      created_by: session.user.id,
      decided_on: String(formData.get("decided_on") ?? "") || null,
    })
    .select("id")
    .single();
  if (error) fail(error.message);
  await writeAuditLog(supabase, {
    organisationId: session.organisation?.id,
    projectId: session.project!.id,
    actorId: session.user.id,
    action: "decision.create",
    entityType: "decisions",
    entityId: data.id,
  });
  revalidatePath("/decisions");
  revalidatePath("/dashboard");
}

export async function updateDecisionStatus(
  decisionId: string,
  status: string,
): Promise<ActionResult> {
  try {
    const session = await guardWrite();
    if (!canApproveDecisions(session.role)) {
      return { error: "Insufficient permissions to change decision status." };
    }
    const allowed = new Set([
      "proposed",
      "under_review",
      "approved",
      "rejected",
      "superseded",
    ]);
    if (!allowed.has(status)) {
      return { error: "Invalid decision status." };
    }
    const supabase = await createClient();
    const patch: Record<string, unknown> = { status };
    if (status === "approved") {
      patch.approved_at = new Date().toISOString();
      patch.approved_by = session.user.id;
    }
    const { error } = await supabase.from("decisions").update(patch).eq("id", decisionId);
    if (error) return { error: error.message };
    revalidatePath("/decisions");
    return { success: "Decision status updated." };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed to update." };
  }
}

export async function createExperiment(formData: FormData): Promise<void> {
  const session = await guardWrite();
  const supabase = await createClient();
  const title = String(formData.get("title") ?? "").trim();
  if (!title) fail("Title is required.");
  const { error } = await supabase.from("experiments").insert({
    project_id: session.project!.id,
    title,
    hypothesis: String(formData.get("hypothesis") ?? "") || null,
    objective: String(formData.get("objective") ?? "") || null,
    methodology: String(formData.get("methodology") ?? "") || null,
    independent_variables: String(formData.get("independent_variables") ?? "") || null,
    dependent_variables: String(formData.get("dependent_variables") ?? "") || null,
    controls: String(formData.get("controls") ?? "") || null,
    status: String(formData.get("status") ?? "planned"),
    created_by: session.user.id,
  });
  if (error) fail(error.message);
  revalidatePath("/experiments");
  revalidatePath("/dashboard");
}

export async function createTask(formData: FormData): Promise<void> {
  const session = await guardWrite();
  const supabase = await createClient();
  const title = String(formData.get("title") ?? "").trim();
  if (!title) fail("Title is required.");
  const { error } = await supabase.from("tasks").insert({
    project_id: session.project!.id,
    title,
    description: String(formData.get("description") ?? "") || null,
    priority: String(formData.get("priority") ?? "medium"),
    workstream: String(formData.get("workstream") ?? "") || null,
    status: String(formData.get("status") ?? "todo"),
    due_at: String(formData.get("due_at") ?? "") || null,
    milestone_id: String(formData.get("milestone_id") ?? "") || null,
    created_by: session.user.id,
    assignee_id: String(formData.get("assignee_id") ?? "") || session.user.id,
  });
  if (error) fail(error.message);
  revalidatePath("/tasks");
  revalidatePath("/dashboard");
}

export async function createMilestone(formData: FormData): Promise<void> {
  const session = await guardWrite();
  const supabase = await createClient();
  const title = String(formData.get("title") ?? "").trim();
  if (!title) fail("Title is required.");
  const { error } = await supabase.from("milestones").insert({
    project_id: session.project!.id,
    title,
    description: String(formData.get("description") ?? "") || null,
    target_date: String(formData.get("target_date") ?? "") || null,
  });
  if (error) fail(error.message);
  revalidatePath("/tasks");
  revalidatePath("/dashboard");
}

export async function createPrompt(formData: FormData): Promise<void> {
  const session = await guardWrite();
  const supabase = await createClient();
  const name = String(formData.get("name") ?? "").trim();
  const content = String(formData.get("content") ?? "").trim();
  if (!name || !content) fail("Name and content are required.");
  const { data: prompt, error } = await supabase
    .from("prompts")
    .insert({
      project_id: session.project!.id,
      name,
      description: String(formData.get("description") ?? "") || null,
      research_area: String(formData.get("research_area") ?? "") || null,
      tags: String(formData.get("tags") ?? "")
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    })
    .select("id")
    .single();
  if (error) fail(error.message);
  const { error: vErr } = await supabase.from("prompt_versions").insert({
    prompt_id: prompt.id,
    version: 1,
    content,
    created_by: session.user.id,
    change_note: "Initial version",
  });
  if (vErr) fail(vErr.message);
  revalidatePath("/prompts");
}

export async function savePromptVersion(
  promptId: string,
  content: string,
  changeNote?: string,
): Promise<ActionResult> {
  try {
    const session = await guardWrite();
    const supabase = await createClient();
    const { data: latest } = await supabase
      .from("prompt_versions")
      .select("version")
      .eq("prompt_id", promptId)
      .order("version", { ascending: false })
      .limit(1)
      .maybeSingle();
    const next = (latest?.version ?? 0) + 1;
    const { error } = await supabase.from("prompt_versions").insert({
      prompt_id: promptId,
      version: next,
      content,
      created_by: session.user.id,
      change_note: changeNote ?? `Version ${next}`,
    });
    if (error) return { error: error.message };
    revalidatePath("/prompts");
    return { success: `Saved version ${next}.` };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed to save." };
  }
}

export async function createArchitectureComponent(formData: FormData): Promise<void> {
  const session = await guardWrite();
  const supabase = await createClient();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) fail("Name is required.");
  const { error } = await supabase.from("architecture_components").insert({
    project_id: session.project!.id,
    name,
    component_type: String(formData.get("component_type") ?? "subsystem"),
    description: String(formData.get("description") ?? "") || null,
    mermaid_source: String(formData.get("mermaid_source") ?? "") || null,
    version_label: String(formData.get("version_label") ?? "") || null,
  });
  if (error) fail(error.message);
  revalidatePath("/architecture");
}

export async function createInvitation(formData: FormData): Promise<void> {
  const session = await requireSession();
  if (!canInvite(session.role) || !session.organisation) {
    fail("Only owner/administrator can invite.");
  }
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const role = String(formData.get("role") ?? "viewer") as OrgRole;
  if (!email) fail("Email is required.");
  if (role === "owner" && session.role !== "owner") {
    fail("Only the owner can invite another owner.");
  }
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("invitations")
    .insert({
      organisation_id: session.organisation.id,
      email,
      role,
      invited_by: session.user.id,
      status: "pending",
      expires_at: new Date(Date.now() + 14 * 86400000).toISOString(),
    })
    .select("id")
    .single();
  if (error) fail(error.message);
  await writeAuditLog(supabase, {
    organisationId: session.organisation.id,
    actorId: session.user.id,
    action: "invitation.create",
    entityType: "invitations",
    entityId: data.id,
    metadata: { email, role },
  });
  revalidatePath("/team");
}

export async function updateMemberRole(
  memberId: string,
  role: OrgRole,
): Promise<ActionResult> {
  try {
    const session = await requireSession();
    if (!canManageTeam(session.role)) return { error: "Insufficient permissions." };
    if (role === "owner" && session.role !== "owner") {
      return { error: "Only the owner can assign owner." };
    }
    const supabase = await createClient();
    const { error } = await supabase
      .from("organisation_members")
      .update({ role })
      .eq("id", memberId);
    if (error) return { error: error.message };
    revalidatePath("/team");
    return { success: "Role updated." };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed to update role." };
  }
}

export async function deactivateMember(memberId: string): Promise<ActionResult> {
  try {
    const session = await requireSession();
    if (!canManageTeam(session.role)) return { error: "Insufficient permissions." };
    const supabase = await createClient();
    const { error } = await supabase
      .from("organisation_members")
      .update({ active: false })
      .eq("id", memberId);
    if (error) return { error: error.message };
    revalidatePath("/team");
    return { success: "Member deactivated." };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed to deactivate." };
  }
}

export async function updateProfile(formData: FormData): Promise<void> {
  const session = await requireSession();
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: String(formData.get("full_name") ?? "").trim() || null,
    })
    .eq("id", session.user.id);
  if (error) fail(error.message);
  revalidatePath("/settings");
}
