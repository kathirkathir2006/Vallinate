import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";
import { hasSupabaseConfig } from "@/lib/env";

export default function LoginPage() {
  return (
    <AuthShell
      title="Sign in"
      subtitle="Private Vallinate workspace — invitation-only KitchenIQ Command Centre."
    >
      <LoginForm showEnvHint={!hasSupabaseConfig()} />
    </AuthShell>
  );
}
