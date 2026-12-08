import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";

export default function SignupPage() {
  return (
    <AuthShell
      title="Closed workspace"
      subtitle="Self-service signup is disabled. Only two Vallinate accounts, created by the owner, can sign in."
    >
      <div className="space-y-4 text-sm text-muted-foreground">
        <p>
          Ask the Vallinate owner to create your Auth user in Supabase and send an organisation
          invitation. Then sign in and accept the invitation from Dashboard or Settings.
        </p>
        <Link
          href="/login"
          className="inline-flex rounded-lg bg-[#00fff6] px-4 py-2 text-sm font-medium text-[#0a0f2c]"
        >
          Back to sign in
        </Link>
      </div>
    </AuthShell>
  );
}
