import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const TONES: Record<string, string> = {
  confirmed_direction: "border-[#00fff6]/40 bg-[#00fff6]/10 text-[#00fff6]",
  proposed: "border-amber-400/30 bg-amber-400/10 text-amber-200",
  under_validation: "border-sky-400/30 bg-sky-400/10 text-sky-200",
  historical_decision: "border-zinc-400/30 bg-zinc-400/10 text-zinc-300",
  hypothesis: "border-violet-400/30 bg-violet-400/10 text-violet-200",
  superseded: "border-rose-400/30 bg-rose-400/10 text-rose-200",
  imported_context: "border-teal-300/30 bg-teal-300/10 text-teal-100",
  approved: "border-[#00fff6]/40 bg-[#00fff6]/10 text-[#00fff6]",
  under_review: "border-sky-400/30 bg-sky-400/10 text-sky-200",
  rejected: "border-rose-400/30 bg-rose-400/10 text-rose-200",
  planned: "border-zinc-400/30 bg-zinc-400/10 text-zinc-300",
  in_progress: "border-sky-400/30 bg-sky-400/10 text-sky-200",
  completed: "border-emerald-400/30 bg-emerald-400/10 text-emerald-200",
  abandoned: "border-rose-400/30 bg-rose-400/10 text-rose-200",
  todo: "border-zinc-400/30 bg-zinc-400/10 text-zinc-300",
  blocked: "border-rose-400/30 bg-rose-400/10 text-rose-200",
  done: "border-emerald-400/30 bg-emerald-400/10 text-emerald-200",
  cancelled: "border-zinc-500/30 bg-zinc-500/10 text-zinc-400",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "font-ui rounded-md px-2 py-0.5 text-[11px] uppercase tracking-wide",
        TONES[status] ?? "border-border text-muted-foreground",
      )}
    >
      {status.replaceAll("_", " ")}
    </Badge>
  );
}
