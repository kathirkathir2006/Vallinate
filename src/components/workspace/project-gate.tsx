import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { InitWorkspaceButton } from "@/components/workspace/init-workspace-button";
import { acceptPendingInvitation } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function ProjectGate({
  title,
  dbReady,
}: {
  title: string;
  dbReady: boolean;
}) {
  if (!dbReady) {
    return (
      <div>
        <PageHeader title={title} description="Database schema is not applied yet." />
        <EmptyState
          title="Database tables missing"
          description="In Supabase SQL editor, run supabase/APPLY_IN_SQL_EDITOR.sql then supabase/migrations/20241208000010_ensure_owner_workspace.sql. Reload afterwards."
        />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title={title}
        description="Your account is signed in. Initialise the Vallinate organisation and KitchenIQ project (one-time, idempotent), or accept an invitation."
      />
      <EmptyState
        title="Workspace not initialised"
        description="Owners: create Vallinate + KitchenIQ with one click. Invited members: paste your invitation ID below."
        action={
          <div className="flex w-full max-w-md flex-col gap-4">
            <InitWorkspaceButton />
            <form action={acceptPendingInvitation} className="flex flex-col gap-2">
              <Input name="invitation_id" placeholder="Invitation UUID (invited users)" />
              <Button type="submit" variant="secondary">
                Accept invitation
              </Button>
            </form>
          </div>
        }
      />
    </div>
  );
}
