import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { requireSession } from "@/lib/auth/session";
import { ensureWorkspaceOrSession } from "@/lib/workspace/ensure";
import { ProjectGate } from "@/components/workspace/project-gate";
import { createClient } from "@/lib/supabase/server";
import { createArchitectureComponent } from "@/app/actions/crud";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { MermaidBlock } from "@/components/architecture/mermaid-block";
import { canManageArchitecture } from "@/lib/auth/permissions";

export default async function ArchitecturePage() {
  const raw = await requireSession();
  const session = await ensureWorkspaceOrSession(raw);
  if (!session.project) {
    return <ProjectGate title="Architecture" dbReady={session.dbReady} />;
  }
  const supabase = await createClient();
  const [{ data: components }, { data: adrs }] = await Promise.all([
    supabase
      .from("architecture_components")
      .select("id, name, component_type, description, mermaid_source, version_label, dependencies, updated_at")
      .eq("project_id", session.project.id)
      .is("deleted_at", null)
      .order("name"),
    supabase
      .from("architecture_decisions")
      .select("id, title, context, decision_text, consequences, adr_number, updated_at")
      .eq("project_id", session.project.id)
      .is("deleted_at", null)
      .order("adr_number", { ascending: true, nullsFirst: false }),
  ]);

  return (
    <div>
      <PageHeader
        title="System Architecture Repository"
        description="Hardware, software, AI, sensors, pipelines, protocols, APIs, database design and ADRs — with Mermaid diagrams."
      />
      {canManageArchitecture(session.role) ? (
        <details className="panel mb-6 p-4">
          <summary className="cursor-pointer font-heading text-white">Add architecture component</summary>
          <form action={createArchitectureComponent} className="mt-4 grid gap-3">
            <div className="space-y-2"><Label htmlFor="name">Name</Label><Input id="name" name="name" required /></div>
            <div className="space-y-2"><Label htmlFor="component_type">Type</Label><Input id="component_type" name="component_type" defaultValue="subsystem" placeholder="hardware | software | ai | sensor | pipeline | api | database" /></div>
            <div className="space-y-2"><Label htmlFor="version_label">Version</Label><Input id="version_label" name="version_label" /></div>
            <div className="space-y-2"><Label htmlFor="description">Description</Label><Textarea id="description" name="description" rows={3} /></div>
            <div className="space-y-2"><Label htmlFor="mermaid_source">Mermaid source</Label><Textarea id="mermaid_source" name="mermaid_source" rows={8} placeholder={"flowchart TD\\n  A[Board] --> B[Load cell]"} /></div>
            <Button type="submit">Save component</Button>
          </form>
        </details>
      ) : null}
      {(components ?? []).length === 0 && (adrs ?? []).length === 0 ? (
        <EmptyState title="No architecture records" description="Seed data or add the first component." />
      ) : (
        <div className="space-y-4">
          {(components ?? []).map((c) => (
            <article key={c.id} className="panel p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-heading text-lg text-white">{c.name}</h2>
                  <p className="text-xs text-muted-foreground">{c.component_type}{c.version_label ? ` · ${c.version_label}` : ""}</p>
                </div>
              </div>
              {c.description ? <p className="mt-3 text-sm text-muted-foreground">{c.description}</p> : null}
              {c.mermaid_source ? <MermaidBlock source={c.mermaid_source} /> : null}
            </article>
          ))}
          {(adrs ?? []).map((a) => (
            <article key={a.id} className="panel p-5">
              <h2 className="font-heading text-lg text-white">
                {a.adr_number != null ? `ADR-${a.adr_number}: ` : ""}{a.title}
              </h2>
              {a.context ? <p className="mt-2 text-sm text-muted-foreground"><span className="text-white">Context:</span> {a.context}</p> : null}
              {a.decision_text ? <p className="mt-2 text-sm text-muted-foreground"><span className="text-white">Decision:</span> {a.decision_text}</p> : null}
              {a.consequences ? <p className="mt-2 text-sm text-muted-foreground"><span className="text-white">Consequences:</span> {a.consequences}</p> : null}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
