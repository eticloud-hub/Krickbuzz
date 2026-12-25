import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CricketWordmark } from "@/components/layout/CricketWordmark";

export interface AuthShellProps {
  title: string;
  subtitle: string;
  backHref?: string;
  backLabel?: string;
  demoNotice?: boolean;
  children: React.ReactNode;
}

export function AuthShell({
  title,
  subtitle,
  backHref = "/matches",
  backLabel = "Back to matches",
  demoNotice = false,
  children,
}: AuthShellProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-[var(--color-canvas)] px-4 py-6 sm:px-6">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col">
        <div className="flex items-center justify-between">
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{backLabel}</span>
          </Link>
        </div>

        <div className="mt-8 flex flex-col items-center text-center">
          <CricketWordmark variant="dark" size="lg" />
          <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-[var(--color-text-primary)]">
            {title}
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--color-text-secondary)]">
            {subtitle}
          </p>
        </div>

        {demoNotice && (
          <div className="mt-4 rounded-[var(--radius-md)] border border-[var(--color-mint-border)] bg-[var(--color-mint-band)] px-3 py-2 text-center text-[11px] font-semibold text-[var(--color-emerald-text)]">
            Demo flow — simulated client-side confirmation (no email sent).
          </div>
        )}

        <div className="mt-6 flex-1">{children}</div>
      </div>
    </div>
  );
}
