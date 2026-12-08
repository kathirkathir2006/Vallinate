import { AppSidebar } from "@/components/layout/sidebar";
import type { SessionContext } from "@/lib/auth/session";

export function AppShell({
  session,
  children,
}: {
  session: SessionContext;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh">
      <AppSidebar
        userLabel={session.profile?.full_name ?? session.user.email}
        role={session.role}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-border/60 bg-[#0a0f2c]/80 px-4 backdrop-blur-md md:px-6">
          <div>
            <p className="font-heading text-sm text-white">
              {session.project?.name ?? "KitchenIQ"}
            </p>
            <p className="text-xs text-muted-foreground">
              {session.organisation?.name ?? "Vallinate"}
              {session.project?.phase ? ` · ${session.project.phase}` : ""}
            </p>
          </div>
        </header>
        <main className="flex-1 px-4 py-6 md:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
