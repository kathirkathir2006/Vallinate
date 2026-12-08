import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusBadge } from "@/components/shared/status-badge";
import { requireSession } from "@/lib/auth/session";
import { ensureWorkspaceOrSession } from "@/lib/workspace/ensure";
import { ProjectGate } from "@/components/workspace/project-gate";
import { createClient } from "@/lib/supabase/server";
import { createExperiment } from "@/app/actions/crud";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { canWriteKnowledge } from "@/lib/auth/permissions";

export default async function ExperimentsPage() {
  const raw = await requireSession();
  const session = await ensureWorkspaceOrSession(raw);
  if (!session.project) {
    return <ProjectGate title="Experiments" dbReady={session.dbReady} />;
  }
  const supabase = await createClient();
  const { data: experiments } = await supabase
    .from("experiments")
    .select("id, title, hypothesis, objective, methodology, independent_variables, dependent_variables, controls, status, updated_at, experiment_results(id, summary, recorded_at)")
    .eq("project_id", session.project.id)
    .is("deleted_at", null)
    .order("updated_at", { ascending: false });

  return (
    <div>
      <PageHeader
        title="Experiment & Validation Tracker"
        description="Hypotheses, methodology, variables, results and limitations linked to research questions."
      />
      {canWriteKnowledge(session.role) ? (
        <details className="panel mb-6 p-4">
          <summary className="cursor-pointer font-heading text-white">New experiment</summary>
          <form action={createExperiment} className="mt-4 grid gap-3">
            <div className="space-y-2"><Label htmlFor="title">Title</Label><Input id="title" name="title" required /></div>
            <div className="space-y-2"><Label htmlFor="status">Status</Label><Input id="status" name="status" defaultValue="planned" /></div>
            <div className="space-y-2"><Label htmlFor="hypothesis">Hypothesis</Label><Textarea id="hypothesis" name="hypothesis" rows={2} /></div>
            <div className="space-y-2"><Label htmlFor="objective">Objective</Label><Textarea id="objective" name="objective" rows={2} /></div>
            <div className="space-y-2"><Label htmlFor="methodology">Methodology</Label><Textarea id="methodology" name="methodology" rows={3} /></div>
            <div className="grid gap-3 md:grid-cols-3">
              <div className="space-y-2"><Label htmlFor="independent_variables">Independent vars</Label><Textarea id="independent_variables" name="independent_variables" rows={2} /></div>
              <div className="space-y-2"><Label htmlFor="dependent_variables">Dependent vars</Label><Textarea id="dependent_variables" name="dependent_variables" rows={2} /></div>
              <div className="space-y-2"><Label htmlFor="controls">Controls</Label><Textarea id="controls" name="controls" rows={2} /></div>
            </div>
            <Button type="submit">Create experiment</Button>
          </form>
        </details>
      ) : null}
      {(experiments ?? []).length === 0 ? (
        <EmptyState title="No experiments" description="Track the first validation experiment." />
      ) : (
        <div className="space-y-3">
          {experiments!.map((e) => (
            <article key={e.id} className="panel p-5">
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-heading text-lg text-white">{e.title}</h2>
                <StatusBadge status={e.status} />
              </div>
              {e.hypothesis ? <p className="mt-2 text-sm text-muted-foreground"><span className="text-white">Hypothesis:</span> {e.hypothesis}</p> : null}
              {e.objective ? <p className="mt-2 text-sm text-muted-foreground"><span className="text-white">Objective:</span> {e.objective}</p> : null}
              {e.methodology ? <p className="mt-2 text-sm text-muted-foreground"><span className="text-white">Method:</span> {e.methodology}</p> : null}
              {(e.experiment_results ?? []).length > 0 ? (
                <div className="mt-3 border-t border-border/50 pt-3">
                  <p className="text-xs uppercase tracking-wide text-[#00fff6]">Results</p>
                  <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                    {e.experiment_results.map((r: { id: string; summary: string }) => (
                      <li key={r.id}>{r.summary}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
