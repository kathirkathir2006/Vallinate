import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusBadge } from "@/components/shared/status-badge";
import { requireSession } from "@/lib/auth/session";
import { ensureWorkspaceOrSession } from "@/lib/workspace/ensure";
import { ProjectGate } from "@/components/workspace/project-gate";
import { createClient } from "@/lib/supabase/server";
import { createDecision } from "@/app/actions/crud";
import {
  markApproved,
  markRejected,
  markUnderReview,
} from "@/app/actions/decisions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { canWriteKnowledge, canApproveDecisions } from "@/lib/auth/permissions";

export default async function DecisionsPage() {
  const raw = await requireSession();
  const session = await ensureWorkspaceOrSession(raw);
  if (!session.project) {
    return <ProjectGate title="Decision Register" dbReady={session.dbReady} />;
  }
  const supabase = await createClient();
  const { data: decisions } = await supabase
    .from("decisions")
    .select("id, decision_code, title, description, rationale, alternatives, evidence, status, decided_on, updated_at")
    .eq("project_id", session.project.id)
    .is("deleted_at", null)
    .order("updated_at", { ascending: false });

  return (
    <div>
      <PageHeader
        title="Decision Register"
        description="Important decisions with rationale, alternatives and evidence. Approved decisions cannot be silently overwritten — only superseded."
      />
      {canWriteKnowledge(session.role) ? (
        <details className="panel mb-6 p-4">
          <summary className="cursor-pointer font-heading text-white">Record decision</summary>
          <form action={createDecision} className="mt-4 grid gap-3 md:grid-cols-2">
            <div className="space-y-2"><Label htmlFor="decision_code">Decision ID</Label><Input id="decision_code" name="decision_code" placeholder="DEC-001" /></div>
            <div className="space-y-2"><Label htmlFor="status">Status</Label><Input id="status" name="status" defaultValue="proposed" /></div>
            <div className="space-y-2 md:col-span-2"><Label htmlFor="title">Title</Label><Input id="title" name="title" required /></div>
            <div className="space-y-2 md:col-span-2"><Label htmlFor="description">Description</Label><Textarea id="description" name="description" rows={3} /></div>
            <div className="space-y-2 md:col-span-2"><Label htmlFor="rationale">Rationale</Label><Textarea id="rationale" name="rationale" rows={3} /></div>
            <div className="space-y-2 md:col-span-2"><Label htmlFor="alternatives">Alternatives considered</Label><Textarea id="alternatives" name="alternatives" rows={3} /></div>
            <div className="space-y-2 md:col-span-2"><Label htmlFor="evidence">Evidence</Label><Textarea id="evidence" name="evidence" rows={3} /></div>
            <Button type="submit">Save decision</Button>
          </form>
        </details>
      ) : null}
      {(decisions ?? []).length === 0 ? (
        <EmptyState title="No decisions yet" description="Record the first architecture or research decision." />
      ) : (
        <div className="space-y-3">
          {decisions!.map((d) => (
            <article key={d.id} className="panel p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-[#00fff6]">{d.decision_code ?? d.id.slice(0, 8)}</p>
                  <h2 className="font-heading text-lg text-white">{d.title}</h2>
                </div>
                <StatusBadge status={d.status} />
              </div>
              {d.description ? <p className="mt-3 text-sm text-muted-foreground">{d.description}</p> : null}
              {d.rationale ? <p className="mt-2 text-sm"><span className="text-white">Rationale:</span> <span className="text-muted-foreground">{d.rationale}</span></p> : null}
              {d.alternatives ? <p className="mt-2 text-sm"><span className="text-white">Alternatives:</span> <span className="text-muted-foreground">{d.alternatives}</span></p> : null}
              {d.evidence ? <p className="mt-2 text-sm"><span className="text-white">Evidence:</span> <span className="text-muted-foreground">{d.evidence}</span></p> : null}
              {canApproveDecisions(session.role) && d.status !== "approved" && d.status !== "superseded" ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  <form action={markUnderReview}>
                    <input type="hidden" name="id" value={d.id} />
                    <Button type="submit" variant="secondary" size="sm">Mark under review</Button>
                  </form>
                  <form action={markApproved}>
                    <input type="hidden" name="id" value={d.id} />
                    <Button type="submit" size="sm">Approve</Button>
                  </form>
                  <form action={markRejected}>
                    <input type="hidden" name="id" value={d.id} />
                    <Button type="submit" variant="destructive" size="sm">Reject</Button>
                  </form>
                </div>
              ) : null}
              {d.status === "approved" ? (
                <p className="mt-3 text-xs text-amber-200">Approved decisions can only move to superseded.</p>
              ) : null}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
