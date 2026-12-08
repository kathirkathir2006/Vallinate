"use client";

import { ROLES, type OrgRole } from "@/lib/auth/permissions";
import { deactivateMember, updateMemberRole } from "@/app/actions/crud";
import { Button } from "@/components/ui/button";

type Member = {
  id: string;
  role: OrgRole;
  active: boolean;
  user_id: string;
  profiles:
    | { id: string; full_name: string | null; email: string | null }
    | { id: string; full_name: string | null; email: string | null }[]
    | null;
};

export function TeamMembersClient({
  members,
  canManage,
  currentUserId,
}: {
  members: Member[];
  canManage: boolean;
  currentUserId: string;
}) {
  return (
    <section>
      <h2 className="font-heading mb-3 text-lg text-white">Members</h2>
      <div className="space-y-2">
        {members.map((m) => {
          const profile = Array.isArray(m.profiles) ? m.profiles[0] : m.profiles;
          return (
            <div key={m.id} className="panel flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="text-white">{profile?.full_name || profile?.email || m.user_id}</p>
                <p className="text-xs text-muted-foreground">
                  {profile?.email}
                  {!m.active ? " · deactivated" : ""}
                </p>
              </div>
              {canManage ? (
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    className="h-9 rounded-lg border border-input bg-transparent px-2 text-sm"
                    defaultValue={m.role}
                    onChange={(e) => {
                      void updateMemberRole(m.id, e.target.value as OrgRole);
                    }}
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r.replaceAll("_", " ")}
                      </option>
                    ))}
                  </select>
                  {m.user_id !== currentUserId && m.active ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      onClick={() => void deactivateMember(m.id)}
                    >
                      Deactivate
                    </Button>
                  ) : null}
                </div>
              ) : (
                <p className="text-sm capitalize text-muted-foreground">
                  {m.role.replaceAll("_", " ")}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
