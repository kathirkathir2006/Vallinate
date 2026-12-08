import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { requireSession } from "@/lib/auth/session";
import { ensureWorkspaceOrSession } from "@/lib/workspace/ensure";
import { ProjectGate } from "@/components/workspace/project-gate";
import { createClient } from "@/lib/supabase/server";
import { LibraryUpload } from "@/components/library/library-upload";
import { canWriteKnowledge } from "@/lib/auth/permissions";
import { sanitizeHref } from "@/lib/security/urls";

export default async function LibraryPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; domain?: string }>;
}) {
  const raw = await requireSession();
  const session = await ensureWorkspaceOrSession(raw);
  const sp = await searchParams;
  if (!session.project) {
    return <ProjectGate title="Research Library" dbReady={session.dbReady} />;
  }
  const supabase = await createClient();
  let query = supabase
    .from("documents")
    .select("id, title, summary, research_domain, doi, external_url, tags, mime_type, created_at, category")
    .eq("project_id", session.project.id)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });
  if (sp.domain) query = query.eq("research_domain", sp.domain);
  if (sp.q) {
    const q = `%${sp.q}%`;
    query = query.or(`title.ilike.${q},summary.ilike.${q},notes.ilike.${q}`);
  }
  const { data: docs } = await query.limit(100);

  return (
    <div>
      <PageHeader
        title="Research Library"
        description="Academic papers, technical reports, datasets and documentation with provenance."
      />
      {canWriteKnowledge(session.role) ? <LibraryUpload /> : null}
      {(docs ?? []).length === 0 ? (
        <EmptyState title="No library documents" description="Upload PDF, DOCX, TXT, CSV or XLSX research materials." />
      ) : (
        <div className="mt-6 space-y-3">
          {docs!.map((d) => (
            <article key={d.id} className="panel p-5">
              <h2 className="font-heading text-lg text-white">{d.title}</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {[d.category, d.research_domain, d.mime_type].filter(Boolean).join(" · ")}
              </p>
              {d.summary ? <p className="mt-2 text-sm text-muted-foreground">{d.summary}</p> : null}
              <div className="mt-2 flex flex-wrap gap-3 text-xs text-[#00fff6]/80">
                {d.doi ? <span>DOI: {d.doi}</span> : null}
                {sanitizeHref(d.external_url) ? (
                  <a
                    href={sanitizeHref(d.external_url)!}
                    className="underline"
                    target="_blank"
                    rel="noreferrer noopener"
                  >
                    Source URL
                  </a>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
