import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { requireSession } from "@/lib/auth/session";
import { DocumentGenerator } from "@/components/documents/document-generator";
import { canUseAI } from "@/lib/auth/permissions";
import { ensureWorkspaceOrSession } from "@/lib/workspace/ensure";
import { ProjectGate } from "@/components/workspace/project-gate";

export default async function DocumentsPage() {
  const raw = await requireSession();
  const session = await ensureWorkspaceOrSession(raw);

  if (!session.project) {
    return <ProjectGate title="Document Generation" dbReady={session.dbReady} />;
  }
  if (!canUseAI(session.role)) {
    return (
      <EmptyState
        title="Read-only role"
        description="Viewers cannot generate documents."
      />
    );
  }

  return (
    <div>
      <PageHeader
        title="Document Generation"
        description="Generate research proposals, technical reports, summaries, architecture docs, meeting minutes and experiment reports. Export Markdown, DOCX or PDF."
      />
      <DocumentGenerator projectId={session.project.id} />
    </div>
  );
}
