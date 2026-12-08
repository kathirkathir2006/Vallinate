import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusBadge } from "@/components/shared/status-badge";
import { requireSession } from "@/lib/auth/session";
import { ensureWorkspaceOrSession } from "@/lib/workspace/ensure";
import { ProjectGate } from "@/components/workspace/project-gate";
import { createClient } from "@/lib/supabase/server";
import { createTask, createMilestone } from "@/app/actions/crud";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { canWriteKnowledge } from "@/lib/auth/permissions";

export default async function TasksPage() {
  const raw = await requireSession();
  const session = await ensureWorkspaceOrSession(raw);
  if (!session.project) {
    return <ProjectGate title="Tasks & Milestones" dbReady={session.dbReady} />;
  }
  const supabase = await createClient();
  const [{ data: tasks }, { data: milestones }] = await Promise.all([
    supabase
      .from("tasks")
      .select("id, title, description, status, priority, workstream, due_at, updated_at")
      .eq("project_id", session.project.id)
      .is("deleted_at", null)
      .order("updated_at", { ascending: false }),
    supabase
      .from("milestones")
      .select("id, title, description, target_date, completed_at")
      .eq("project_id", session.project.id)
      .is("deleted_at", null)
      .order("target_date", { ascending: true }),
  ]);

  return (
    <div>
      <PageHeader
        title="Tasks & Milestones"
        description="Workstreams, owners, due dates, priority, status and milestone progress."
      />
      {canWriteKnowledge(session.role) ? (
        <div className="mb-6 grid gap-4 lg:grid-cols-2">
          <details className="panel p-4" open>
            <summary className="cursor-pointer font-heading text-white">New task</summary>
            <form action={createTask} className="mt-4 grid gap-3">
              <div className="space-y-2"><Label htmlFor="title">Title</Label><Input id="title" name="title" required /></div>
              <div className="space-y-2"><Label htmlFor="workstream">Workstream</Label><Input id="workstream" name="workstream" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label htmlFor="priority">Priority</Label><Input id="priority" name="priority" defaultValue="medium" /></div>
                <div className="space-y-2"><Label htmlFor="status">Status</Label><Input id="status" name="status" defaultValue="todo" /></div>
              </div>
              <div className="space-y-2"><Label htmlFor="due_at">Due (ISO datetime)</Label><Input id="due_at" name="due_at" type="datetime-local" /></div>
              <div className="space-y-2"><Label htmlFor="description">Description</Label><Textarea id="description" name="description" rows={3} /></div>
              <Button type="submit">Create task</Button>
            </form>
          </details>
          <details className="panel p-4">
            <summary className="cursor-pointer font-heading text-white">New milestone</summary>
            <form action={createMilestone} className="mt-4 grid gap-3">
              <div className="space-y-2"><Label htmlFor="mtitle">Title</Label><Input id="mtitle" name="title" required /></div>
              <div className="space-y-2"><Label htmlFor="target_date">Target date</Label><Input id="target_date" name="target_date" type="date" /></div>
              <div className="space-y-2"><Label htmlFor="mdesc">Description</Label><Textarea id="mdesc" name="description" rows={3} /></div>
              <Button type="submit">Create milestone</Button>
            </form>
          </details>
        </div>
      ) : null}
      <section className="mb-8">
        <h2 className="font-heading mb-3 text-lg text-white">Milestones</h2>
        {(milestones ?? []).length === 0 ? (
          <p className="text-sm text-muted-foreground">No milestones yet.</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {milestones!.map((m) => (
              <div key={m.id} className="panel p-4">
                <h3 className="text-white">{m.title}</h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  {m.completed_at ? "Completed" : m.target_date ?? "No target date"}
                </p>
                {m.description ? <p className="mt-2 text-sm text-muted-foreground">{m.description}</p> : null}
              </div>
            ))}
          </div>
        )}
      </section>
      <section>
        <h2 className="font-heading mb-3 text-lg text-white">Tasks</h2>
        {(tasks ?? []).length === 0 ? (
          <EmptyState title="No tasks" description="Create the first work item." />
        ) : (
          <div className="space-y-3">
            {tasks!.map((t) => (
              <article key={t.id} className="panel flex flex-wrap items-start justify-between gap-3 p-4">
                <div>
                  <h3 className="text-white">{t.title}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {[t.workstream, t.priority, t.due_at].filter(Boolean).join(" · ")}
                  </p>
                  {t.description ? <p className="mt-2 text-sm text-muted-foreground">{t.description}</p> : null}
                </div>
                <StatusBadge status={t.status} />
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
