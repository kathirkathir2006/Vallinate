"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function InitWorkspaceButton({
  label = "Initialise Vallinate / KitchenIQ workspace",
}: {
  label?: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onClick() {
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/workspace/init", { method: "POST" });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || `Init failed (${res.status})`);
      router.replace("/dashboard");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Initialisation failed");
      setPending(false);
    }
  }

  return (
    <div className="space-y-2">
      <Button type="button" onClick={() => void onClick()} disabled={pending}>
        {pending ? "Initialising…" : label}
      </Button>
      {error ? <p className="text-sm text-rose-300">{error}</p> : null}
    </div>
  );
}
