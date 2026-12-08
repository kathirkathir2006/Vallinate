export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-dvh items-center justify-center px-4 py-12">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgb(0_255_246_/_10%),transparent_35%),radial-gradient(circle_at_80%_0%,rgb(80_100_255_/_18%),transparent_40%)]" />
      <div className="panel relative w-full max-w-md p-8">
        <p className="text-xs uppercase tracking-[0.22em] text-[#00fff6]">Vallinate</p>
        <h1 className="font-heading mt-2 text-2xl text-white">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}
