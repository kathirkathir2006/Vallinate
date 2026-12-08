"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronsLeft, ChevronsRight } from "lucide-react";
import { useState } from "react";
import { APP_NAV, APP_SHORT, COMPANY } from "@/lib/nav";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

type SidebarProps = {
  userLabel?: string | null;
  role?: string | null;
};

export function AppSidebar({ userLabel, role }: SidebarProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <TooltipProvider delay={200}>
      <aside
        className={cn(
          "sticky top-0 z-30 flex h-dvh flex-col border-r border-sidebar-border bg-sidebar/95 backdrop-blur-md transition-[width] duration-300",
          collapsed ? "w-[72px]" : "w-[272px]",
        )}
      >
        <div className="flex items-center gap-3 border-b border-sidebar-border px-4 py-4">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#00fff6]/15 ring-1 ring-[#00fff6]/40">
            <span className="font-heading text-sm font-bold text-[#00fff6]">V</span>
          </div>
          {!collapsed && (
            <div className="min-w-0 animate-in fade-in duration-300">
              <p className="font-heading text-sm font-semibold tracking-wide text-white">
                {COMPANY}
              </p>
              <p className="truncate text-xs text-muted-foreground">{APP_SHORT} Command Centre</p>
            </div>
          )}
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-2 py-3" aria-label="Primary">
          {APP_NAV.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            const link = (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "font-ui group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
                  active
                    ? "nav-active glow-teal"
                    : "text-sidebar-foreground/80 hover:bg-sidebar-accent/70 hover:text-white",
                )}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    active ? "text-[#00fff6]" : "text-muted-foreground group-hover:text-[#00fff6]",
                  )}
                />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );

            if (collapsed) {
              return (
                <Tooltip key={item.href}>
                  <TooltipTrigger
                    render={
                      <Link
                        href={item.href}
                        className={cn(
                          "font-ui group flex items-center justify-center rounded-lg px-3 py-2.5 text-sm transition-colors",
                          active
                            ? "nav-active glow-teal"
                            : "text-sidebar-foreground/80 hover:bg-sidebar-accent/70 hover:text-white",
                        )}
                      />
                    }
                  >
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0",
                        active ? "text-[#00fff6]" : "text-muted-foreground",
                      )}
                    />
                  </TooltipTrigger>
                  <TooltipContent side="right">{item.label}</TooltipContent>
                </Tooltip>
              );
            }
            return link;
          })}
        </nav>

        <div className="border-t border-sidebar-border p-3">
          {!collapsed && (
            <div className="mb-3 rounded-lg bg-matte/40 px-3 py-2">
              <p className="truncate text-xs text-muted-foreground">Signed in</p>
              <p className="truncate text-sm text-white">{userLabel ?? "Member"}</p>
              {role && (
                <p className="mt-0.5 truncate text-[11px] uppercase tracking-wider text-[#00fff6]/80">
                  {role.replaceAll("_", " ")}
                </p>
              )}
            </div>
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="w-full justify-center text-muted-foreground hover:text-[#00fff6]"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}
          >
            {collapsed ? <ChevronsRight className="h-4 w-4" /> : <ChevronsLeft className="h-4 w-4" />}
            {!collapsed && <span className="ml-2">Collapse</span>}
          </Button>
        </div>
      </aside>
    </TooltipProvider>
  );
}
