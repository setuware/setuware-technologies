import { LogoMark } from "@/components/layout/logo";

import { InstallButton } from "./install-button";

/** Dark branded frame for sign-in, forgot-password and set-password pages. */
export function AuthCard({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="dark relative flex min-h-dvh items-center justify-center overflow-hidden bg-[#0b1020] px-4 py-16 text-foreground">
      <div aria-hidden className="core-backdrop core-backdrop-dark pointer-events-none absolute inset-0" />
      <div className="relative w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <LogoMark className="size-14" />
          <h1 className="mt-5 font-display text-2xl font-semibold tracking-tight text-white">{title}</h1>
          <p className="mt-1.5 text-sm text-white/60">{subtitle}</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#0e1426] p-6">{children}</div>
        <InstallButton />
        <p className="mt-6 text-center text-xs text-white/55">Authorised staff only. Sign-ins are logged.</p>
      </div>
    </div>
  );
}
