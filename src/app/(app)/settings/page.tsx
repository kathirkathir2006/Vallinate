import { PageHeader } from "@/components/shared/page-header";
import { requireSession } from "@/lib/auth/session";
import { updateProfile } from "@/app/actions/crud";
import { acceptPendingInvitation, signOut } from "@/app/actions/auth";
import { hasOpenAIConfig, hasSupabaseConfig } from "@/lib/env";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ensureWorkspaceOrSession } from "@/lib/workspace/ensure";
import { InitWorkspaceButton } from "@/components/workspace/init-workspace-button";

export default async function SettingsPage() {
  const raw = await requireSession();
  const session = await ensureWorkspaceOrSession(raw);

  return (
    <div>
      <PageHeader
        title="Settings"
        description="Profile, invitations and environment status."
      />

      <section className="panel mb-6 p-5">
        <h2 className="font-heading text-lg text-white">Profile</h2>
        <form action={updateProfile} className="mt-4 max-w-md space-y-3">
          <div className="space-y-2">
            <Label htmlFor="full_name">Full name</Label>
            <Input
              id="full_name"
              name="full_name"
              defaultValue={session.profile?.full_name ?? ""}
            />
          </div>
          <div className="space-y-2">
            <Label>Email</Label>
            <Input value={session.user.email ?? ""} disabled />
          </div>
          <Button type="submit">Save profile</Button>
        </form>
      </section>

      {!session.organisation ? (
        <section className="panel mb-6 p-5">
          <h2 className="font-heading text-lg text-white">Initialise workspace</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Owners can create the Vallinate organisation and KitchenIQ project in one step. Invited
            members should paste an invitation ID instead.
          </p>
          <div className="mt-4 max-w-md space-y-4">
            <InitWorkspaceButton />
            <form action={acceptPendingInvitation} className="flex flex-col gap-2">
              <Input name="invitation_id" placeholder="Invitation UUID (invited users)" />
              <Button type="submit" variant="secondary">
                Accept invitation
              </Button>
            </form>
          </div>
        </section>
      ) : (
        <section className="panel mb-6 p-5">
          <h2 className="font-heading text-lg text-white">Workspace</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Organisation</dt>
              <dd className="text-white">{session.organisation.name}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Role</dt>
              <dd className="text-white">{session.role?.replaceAll("_", " ")}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Project</dt>
              <dd className="text-white">{session.project?.name ?? "—"}</dd>
            </div>
          </dl>
        </section>
      )}

      <section className="panel mb-6 p-5">
        <h2 className="font-heading text-lg text-white">Environment</h2>
        <ul className="mt-3 space-y-2 text-sm">
          <li className="flex justify-between">
            <span>Supabase</span>
            <span className={hasSupabaseConfig() ? "text-emerald-300" : "text-amber-300"}>
              {hasSupabaseConfig() ? "Configured" : "Missing"}
            </span>
          </li>
          <li className="flex justify-between">
            <span>OpenAI</span>
            <span className={hasOpenAIConfig() ? "text-emerald-300" : "text-amber-300"}>
              {hasOpenAIConfig() ? "Configured" : "Missing"}
            </span>
          </li>
        </ul>
      </section>

      <form action={signOut}>
        <Button type="submit" variant="destructive">
          Sign out
        </Button>
      </form>
    </div>
  );
}
