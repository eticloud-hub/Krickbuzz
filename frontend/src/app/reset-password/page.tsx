import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { AuthShell } from "@/components/auth/AuthShell";

export default function ResetPasswordPage() {
  return (
    <AuthShell
      title="Password Reset Complete"
      subtitle="You can now sign in with your updated credentials."
      backHref="/login"
      backLabel="Back to sign in"
      demoNotice
    >
      <div className="space-y-5 rounded-[var(--radius-lg)] border border-[var(--color-mint-border)] bg-[var(--color-mint-band)] p-6 text-center">
        <CheckCircle2
          className="mx-auto h-12 w-12 text-[var(--color-emerald-text)]"
          aria-hidden="true"
        />
        <div>
          <h2 className="text-base font-extrabold text-[var(--color-text-primary)]">
            You&apos;re All Set!
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[var(--color-text-secondary)]">
            This demo password reset flow completed successfully. No backend
            account credentials were changed.
          </p>
        </div>
        <div className="space-y-2">
          <Link
            href="/login"
            className="inline-flex h-11 w-full items-center justify-center rounded-full bg-[var(--color-emerald-dark)] text-sm font-bold text-white hover:opacity-95"
          >
            Return to Sign In
          </Link>
          <Link
            href="/matches/demo"
            className="inline-flex h-10 w-full items-center justify-center rounded-full border border-[var(--color-mint-border)] bg-white text-xs font-bold text-[var(--color-text-primary)]"
          >
            Go to Live Match
          </Link>
        </div>
      </div>
    </AuthShell>
  );
}
