"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const router = useRouter();

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[50vh] max-w-lg flex-col justify-center px-6 py-16">
      <h1 className="font-heading text-2xl text-white">Something went wrong</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        If you just signed in, your Auth user may exist but database tables or membership are not
        ready. Apply{" "}
        <code className="text-[#00fff6]">supabase/APPLY_IN_SQL_EDITOR.sql</code> in Supabase, then
        click Initialise workspace on the dashboard.
      </p>
      <div className="mt-6 flex gap-3">
        <Button type="button" onClick={reset}>
          Try again
        </Button>
        <Button type="button" variant="secondary" onClick={() => router.push("/login")}>
          Back to login
        </Button>
      </div>
      {error.digest ? (
        <p className="mt-4 text-xs text-muted-foreground">Error id: {error.digest}</p>
      ) : null}
    </div>
  );
}
