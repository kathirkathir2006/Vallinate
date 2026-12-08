import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { requireSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { createInvitation } from "@/app/actions/crud";
import { canInvite, canManageTeam, ROLES } from "@/lib/auth/permissions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TeamMembersClient } from "@/components/team/team-members-client";

export default async function TeamPage() {
  const session = await requireSession();
  if (!session.organisation) {
    return (
      <EmptyState
        title="Team unavailable"
        description="Claim owner access or accept an invitation first."
      />
    );
  }

  const supabase = await createClient();
  const [{ data: members }, { data: invitations }, { data: audits }] =
    await Promise.all([
      supabase
        .from("organisation_members")
        .select(
          "id, role, active, user_id, profiles(id, full_name, email)",
        )
        .eq("organisation_id", session.organisation.id)
        .is("deleted_at", null)
        .order("created_at"),
      canInvite(session.role)
        ? supabase
            .from("invitations")
            .select("id, email, role, status, created_at, expires_at")
            .eq("organisation_id", session.organisation.id)
            .order("created_at", { ascending: false })
            .limit(30)
        : Promise.resolve({ data: [] as Array<Record<string, unknown>> }),
      canManageTeam(session.role)
        ? supabase
            .from("audit_logs")
            .select("id, action, entity_type, created_at, metadata")
            .eq("organisation_id", session.organisation.id)
            .order("created_at", { ascending: false })
            .limit(20)
        : Promise.resolve({ data: [] as Array<Record<string, unknown>> }),
    ]);

  return (
    <div>
      <PageHeader
        title="Team Collaboration"
        description="Invitation-only access with server-enforced roles: Owner, Administrator, Academic Advisor, Research Contributor, Intern, Viewer."
      />

      {canInvite(session.role) ? (
        <details className="panel mb-6 p-4" open>
          <summary className="cursor-pointer font-heading text-white">Invite member</summary>
          <form action={createInvitation} className="mt-4 grid gap-3 md:grid-cols-[1fr_220px_auto]">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="role">Role</Label>
              <select
                id="role"
                name="role"
                className="h-9 w-full rounded-lg border border-input bg-transparent px-3 text-sm"
                defaultValue="research_contributor"
              >
                {ROLES.filter((r) => r !== "owner" || session.role === "owner").map((r) => (
                  <option key={r} value={r}>
                    {r.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end">
              <Button type="submit">Send invitation</Button>
            </div>
          </form>
          <p className="mt-3 text-xs text-muted-foreground">
            Academic advisors do not automatically receive administrator access. Interns do not
            receive ownership or unrestricted confidential access.
          </p>
        </details>
      ) : null}

      <TeamMembersClient
        members={(members ?? []) as never}
        canManage={canManageTeam(session.role)}
        currentUserId={session.user.id}
      />

      {canInvite(session.role) ? (
        <section className="mt-8">
          <h2 className="font-heading mb-3 text-lg text-white">Invitations</h2>
          {(invitations ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">No invitations yet.</p>
          ) : (
            <div className="space-y-2">
              {(invitations as Array<{ id: string; email: string; role: string; status: string }>).map(
                (inv) => (
                  <div key={inv.id} className="panel flex justify-between gap-3 p-3 text-sm">
                    <span className="text-white">{inv.email}</span>
                    <span className="text-muted-foreground">
                      {inv.role.replaceAll("_", " ")} · {inv.status}
                    </span>
                  </div>
                ),
              )}
            </div>
          )}
        </section>
      ) : null}

      {canManageTeam(session.role) ? (
        <section className="mt-8">
          <h2 className="font-heading mb-3 text-lg text-white">Audit log</h2>
          {(audits ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">No audit events yet.</p>
          ) : (
            <div className="space-y-2">
              {(audits as Array<{ id: string; action: string; entity_type: string; created_at: string }>).map(
                (a) => (
                  <div key={a.id} className="panel p-3 text-sm text-muted-foreground">
                    <span className="text-white">{a.action}</span> · {a.entity_type} ·{" "}
                    {new Date(a.created_at).toLocaleString("en-GB", { timeZone: "Europe/London" })}{" "}
                    Europe/London
                  </div>
                ),
              )}
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
}
