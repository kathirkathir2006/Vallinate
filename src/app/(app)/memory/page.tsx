import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusBadge } from "@/components/shared/status-badge";
import { createKnowledgeRecord } from "@/app/actions/crud";
import { requireSession } from "@/lib/auth/session";
import { ensureWorkspaceOrSession } from "@/lib/workspace/ensure";
import { ProjectGate } from "@/components/workspace/project-gate";
import { createClient } from "@/lib/supabase/server";
import { canWriteKnowledge } from "@/lib/auth/permissions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

export default async function MemoryPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const raw = await requireSession();
  const session = await ensureWorkspaceOrSession(raw);
  const sp = await searchParams;
  if (!session.project) {
    return <ProjectGate title="Project Memory" dbReady={session.dbReady} />;
  }

  const supabase = await createClient();
  let query = supabase
    .from("knowledge_records")
    .select(
      "id, title, summary, body, status, project_area, author_name, tags, source_label, updated_at",
    )
    .eq("project_id", session.project.id)
    .is("deleted_at", null)
    .order("updated_at", { ascending: false });

  if (sp.status) query = query.eq("status", sp.status);
  if (sp.q) {
    const q = `%${sp.q}%`;
    query = query.or(`title.ilike.${q},summary.ilike.${q},body.ilike.${q}`);
  }

  const { data: records } = await query.limit(100);
  const canWrite = canWriteKnowledge(session.role);

  return (
    <div>
      <PageHeader
        title="KitchenIQ Permanent Project Memory"
        description="Searchable knowledge repository. Records persist across sessions. Statuses distinguish confirmed directions from proposals and hypotheses. Imported context is not independently verified science."
      />

      <form
        method="get"
        className="panel mb-6 grid gap-3 p-4 md:grid-cols-[1fr_180px_auto]"
      >
        <Input name="q" placeholder="Keyword search…" defaultValue={sp.q} />
        <Input name="status" placeholder="Filter status" defaultValue={sp.status} />
        <Button type="submit" variant="secondary">
          Search
        </Button>
      </form>

      {canWrite ? (
        <details className="panel mb-6 p-4">
          <summary className="cursor-pointer font-heading text-white">Add knowledge record</summary>
          <form action={createKnowledgeRecord} className="mt-4 grid gap-3 md:grid-cols-2">
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="title">Title</Label>
              <Input id="title" name="title" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Input
                id="status"
                name="status"
                defaultValue="proposed"
                placeholder="proposed | confirmed_direction | under_validation…"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="project_area">Project area</Label>
              <Input id="project_area" name="project_area" />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="summary">Summary</Label>
              <Textarea id="summary" name="summary" rows={2} />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="body">Body</Label>
              <Textarea id="body" name="body" rows={5} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="author_name">Author</Label>
              <Input id="author_name" name="author_name" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tags">Tags (comma-separated)</Label>
              <Input id="tags" name="tags" />
            </div>
            <div className="md:col-span-2">
              <Button type="submit">Save record</Button>
            </div>
          </form>
        </details>
      ) : null}

      {(records ?? []).length === 0 ? (
        <EmptyState
          title="No knowledge records"
          description="Seed migrations load KitchenIQ context. Apply SQL migrations or add the first record."
        />
      ) : (
        <div className="space-y-3">
          {records!.map((r) => (
            <article key={r.id} className="panel p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-heading text-lg text-white">{r.title}</h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {[r.project_area, r.author_name, r.source_label].filter(Boolean).join(" · ") ||
                      "KitchenIQ memory"}
                  </p>
                </div>
                <StatusBadge status={r.status} />
              </div>
              {r.summary ? (
                <p className="mt-3 text-sm text-muted-foreground">{r.summary}</p>
              ) : null}
              {r.body ? (
                <p className="mt-2 line-clamp-4 whitespace-pre-wrap text-sm text-white/90">{r.body}</p>
              ) : null}
              {(r.tags ?? []).length > 0 ? (
                <p className="mt-3 text-xs text-[#00fff6]/80">{r.tags.join(" · ")}</p>
              ) : null}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
