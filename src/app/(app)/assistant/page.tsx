import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { requireSession } from "@/lib/auth/session";
import { ensureWorkspaceOrSession } from "@/lib/workspace/ensure";
import { ProjectGate } from "@/components/workspace/project-gate";
import { createClient } from "@/lib/supabase/server";
import { canUseAI } from "@/lib/auth/permissions";
import { AssistantClient } from "@/components/assistant/assistant-client";

export default async function AssistantPage() {
  const raw = await requireSession();
  const session = await ensureWorkspaceOrSession(raw);
  if (!session.project) {
    return <ProjectGate title="AI Research Assistant" dbReady={session.dbReady} />;
  }
  if (!canUseAI(session.role)) {
    return <EmptyState title="Read-only role" description="Viewers cannot use the AI research assistant." />;
  }
  const supabase = await createClient();
  const { data: conversations } = await supabase
    .from("conversations")
    .select("id, title, updated_at")
    .eq("project_id", session.project.id)
    .eq("user_id", session.user.id)
    .is("deleted_at", null)
    .order("updated_at", { ascending: false })
    .limit(20);

  return (
    <div>
      <PageHeader
        title="AI Research Assistant"
        description="Answers are grounded in KitchenIQ project memory and documents. Stored facts are labelled separately from AI suggestions. No invented citations."
      />
      <AssistantClient initialConversations={conversations ?? []} projectId={session.project.id} />
    </div>
  );
}
