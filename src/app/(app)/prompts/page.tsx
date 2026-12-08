import { PageHeader } from "@/components/shared/page-header";
import { requireSession } from "@/lib/auth/session";
import { ensureWorkspaceOrSession } from "@/lib/workspace/ensure";
import { ProjectGate } from "@/components/workspace/project-gate";
import { createClient } from "@/lib/supabase/server";
import { createPrompt } from "@/app/actions/crud";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { PromptStudioClient } from "@/components/prompts/prompt-studio-client";
import { canWriteKnowledge } from "@/lib/auth/permissions";

export default async function PromptsPage() {
  const raw = await requireSession();
  const session = await ensureWorkspaceOrSession(raw);
  if (!session.project) {
    return <ProjectGate title="Prompt Studio" dbReady={session.dbReady} />;
  }
  const supabase = await createClient();
  const { data: prompts } = await supabase
    .from("prompts")
    .select("id, name, description, research_area, tags, approved, updated_at, prompt_versions(id, version, content, change_note, created_at)")
    .eq("project_id", session.project.id)
    .is("deleted_at", null)
    .order("updated_at", { ascending: false });

  return (
    <div>
      <PageHeader
        title="Prompt Studio"
        description="Generate, version, tag and approve research prompts grounded in KitchenIQ memory."
      />
      {canWriteKnowledge(session.role) ? (
        <details className="panel mb-6 p-4">
          <summary className="cursor-pointer font-heading text-white">Create prompt</summary>
          <form action={createPrompt} className="mt-4 grid gap-3">
            <div className="space-y-2"><Label htmlFor="name">Name</Label><Input id="name" name="name" required /></div>
            <div className="space-y-2"><Label htmlFor="research_area">Research area</Label><Input id="research_area" name="research_area" /></div>
            <div className="space-y-2"><Label htmlFor="tags">Tags</Label><Input id="tags" name="tags" /></div>
            <div className="space-y-2"><Label htmlFor="description">Description</Label><Textarea id="description" name="description" rows={2} /></div>
            <div className="space-y-2"><Label htmlFor="content">Prompt content</Label><Textarea id="content" name="content" rows={8} required /></div>
            <Button type="submit">Save prompt</Button>
          </form>
        </details>
      ) : null}
      <PromptStudioClient prompts={prompts ?? []} canWrite={canWriteKnowledge(session.role)} />
    </div>
  );
}
