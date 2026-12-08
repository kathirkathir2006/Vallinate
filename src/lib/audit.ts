import type { SupabaseClient } from "@supabase/supabase-js";

export type AuditLogInput = {
  organisationId?: string | null;
  projectId?: string | null;
  actorId: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata?: Record<string, unknown>;
};

export async function writeAuditLog(
  supabase: SupabaseClient,
  input: AuditLogInput,
): Promise<void> {
  const { error } = await supabase.from("audit_logs").insert({
    organisation_id: input.organisationId ?? null,
    project_id: input.projectId ?? null,
    actor_id: input.actorId,
    action: input.action,
    entity_type: input.entityType,
    entity_id: input.entityId,
    metadata: input.metadata ?? {},
  });

  if (error) {
    throw new Error(`Failed to write audit log: ${error.message}`);
  }
}