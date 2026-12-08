import Link from "next/link";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { requireSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { ensureWorkspaceOrSession } from "@/lib/workspace/ensure";
import { ProjectGate } from "@/components/workspace/project-gate";

export default async function DashboardPage() {
  const raw = await requireSession();
  const session = await ensureWorkspaceOrSession(raw);

  if (!session.project) {
    return <ProjectGate title="Command Dashboard" dbReady={session.dbReady} />;
  }

  const supabase = await createClient();
  const projectId = session.project.id;

  const [
    knowledge,
    decisions,
    experiments,
    tasks,
    milestones,
    documents,
    topics,
    audit,
  ] = await Promise.all([
    supabase
      .from("knowledge_records")
      .select("id, title, status, updated_at")
      .eq("project_id", projectId)
      .is("deleted_at", null)
      .order("updated_at", { ascending: false })
      .limit(6),
    supabase
      .from("decisions")
      .select("id, title, status, updated_at")
      .eq("project_id", projectId)
      .is("deleted_at", null)
      .order("updated_at", { ascending: false })
      .limit(5),
    supabase
      .from("experiments")
      .select("id, title, status")
      .eq("project_id", projectId)
      .is("deleted_at", null)
      .in("status", ["planned", "in_progress"]),
    supabase
      .from("tasks")
      .select("id, title, status, priority, due_at")
      .eq("project_id", projectId)
      .is("deleted_at", null)
      .neq("status", "done")
      .neq("status", "cancelled")
      .order("due_at", { ascending: true, nullsFirst: false })
      .limit(8),
    supabase
      .from("milestones")
      .select("id, title, target_date, completed_at")
      .eq("project_id", projectId)
      .is("deleted_at", null)
      .order("target_date", { ascending: true }),
    supabase
      .from("documents")
      .select("id, title, created_at")
      .eq("project_id", projectId)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("research_topics")
      .select("id, title, status")
      .eq("project_id", projectId)
      .is("deleted_at", null)
      .limit(8),
    supabase
      .from("audit_logs")
      .select("id, action, entity_type, created_at, actor_id")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false })
      .limit(8),
  ]);

  const openQuestions =
    knowledge.data?.filter((k) =>
      ["proposed", "under_validation", "hypothesis"].includes(k.status),
    ) ?? [];

  const cards = [
    { label: "Knowledge records", value: knowledge.data?.length ? "Loaded" : "0", href: "/memory" },
    {
      label: "Open decisions",
      value: String(
        decisions.data?.filter((d) => ["proposed", "under_review"].includes(d.status)).length ?? 0,
      ),
      href: "/decisions",
    },
    {
      label: "Active experiments",
      value: String(experiments.data?.length ?? 0),
      href: "/experiments",
    },
    {
      label: "Pending tasks",
      value: String(tasks.data?.length ?? 0),
      href: "/tasks",
    },
  ];

  return (
    <div>
      <PageHeader
        title="Command Dashboard"
        description={`Live KitchenIQ operating view for ${session.organisation?.name ?? "Vallinate"}. Metrics are computed from stored project data only.`}
      />

      <section className="panel mb-6 p-5">
        <p className="text-xs uppercase tracking-[0.18em] text-[#00fff6]">Project overview</p>
        <h2 className="font-heading mt-2 text-xl text-white">{session.project.name}</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Phase: {session.project.phase ?? "Not set"}
          {session.project.current_focus ? ` · Focus: ${session.project.current_focus}` : ""}
        </p>
      </section>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <Link key={card.label} href={card.href} className="panel block p-4 transition hover:glow-teal">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">{card.label}</p>
            <p className="font-heading mt-2 text-3xl text-white">{card.value}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Active research areas" href="/memory">
          {(topics.data ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">No research topics yet.</p>
          ) : (
            <ul className="space-y-2">
              {topics.data!.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-white">{t.title}</span>
                  <StatusBadge status={t.status} />
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Open technical questions" href="/memory">
          {openQuestions.length === 0 ? (
            <p className="text-sm text-muted-foreground">No open questions in memory.</p>
          ) : (
            <ul className="space-y-2">
              {openQuestions.slice(0, 6).map((q) => (
                <li key={q.id} className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-white">{q.title}</span>
                  <StatusBadge status={q.status} />
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Recent decisions" href="/decisions">
          {(decisions.data ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">No decisions recorded.</p>
          ) : (
            <ul className="space-y-2">
              {decisions.data!.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-white">{d.title}</span>
                  <StatusBadge status={d.status} />
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Recent documents" href="/library">
          {(documents.data ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">No uploaded documents yet.</p>
          ) : (
            <ul className="space-y-2">
              {documents.data!.map((d) => (
                <li key={d.id} className="text-sm text-white">
                  {d.title}
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Pending tasks" href="/tasks">
          {(tasks.data ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">No open tasks.</p>
          ) : (
            <ul className="space-y-2">
              {tasks.data!.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-white">{t.title}</span>
                  <StatusBadge status={t.status} />
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Experiments in progress" href="/experiments">
          {(experiments.data ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">No active experiments.</p>
          ) : (
            <ul className="space-y-2">
              {experiments.data!.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-white">{e.title}</span>
                  <StatusBadge status={e.status} />
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Project milestones" href="/tasks">
          {(milestones.data ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">No milestones yet.</p>
          ) : (
            <ul className="space-y-2">
              {milestones.data!.map((m) => (
                <li key={m.id} className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-white">{m.title}</span>
                  <span className="text-xs text-muted-foreground">
                    {m.completed_at ? "Done" : m.target_date ?? "No date"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Team activity" href="/team">
          {(audit.data ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">No audited activity yet.</p>
          ) : (
            <ul className="space-y-2">
              {audit.data!.map((a) => (
                <li key={a.id} className="text-sm text-muted-foreground">
                  <span className="text-white">{a.action}</span> · {a.entity_type}
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}

function Panel({
  title,
  href,
  children,
}: {
  title: string;
  href: string;
  children: React.ReactNode;
}) {
  return (
    <section className="panel p-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-heading text-base text-white">{title}</h2>
        <Link href={href} className="text-xs text-[#00fff6] hover:underline">
          Open
        </Link>
      </div>
      {children}
    </section>
  );
}
