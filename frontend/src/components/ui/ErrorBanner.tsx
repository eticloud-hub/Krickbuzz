"use client";

import React from "react";
import { AlertCircle, AlertTriangle, Info, RefreshCw } from "lucide-react";

export type BannerTone = "error" | "warning" | "info";

export interface ErrorBannerProps {
  title?: string;
  message: string;
  tone?: BannerTone;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

const TONE_STYLES: Record<
  BannerTone,
  { container: string; icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }> }
> = {
  error: {
    container:
      "border-[var(--color-live-red)]/30 bg-[var(--color-live-red-bg)] text-[#991026]",
    icon: AlertCircle,
  },
  warning: {
    container:
      "border-amber-400/50 bg-[var(--color-warning-bg)] text-[var(--color-warning-text)]",
    icon: AlertTriangle,
  },
  info: {
    container:
      "border-[var(--color-info-teal)]/35 bg-[var(--color-info-teal-bg)] text-[var(--color-info-teal-text)]",
    icon: Info,
  },
};

export function ErrorBanner({
  title,
  message,
  tone = "error",
  onRetry,
  retryLabel = "Retry",
  className = "",
}: ErrorBannerProps) {
  const { container, icon: Icon } = TONE_STYLES[tone];

  return (
    <div
      role="alert"
      className={`flex flex-wrap items-start justify-between gap-3 rounded-[var(--radius-md)] border px-3.5 py-3 text-xs ${container} ${className}`}
    >
      <div className="flex min-w-0 flex-1 items-start gap-2.5">
        <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden={true} />
        <div className="min-w-0">
          {title && <p className="font-bold leading-snug">{title}</p>}
          <p className={title ? "mt-0.5 leading-relaxed" : "font-medium leading-relaxed"}>
            {message}
          </p>
        </div>
      </div>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-current/30 bg-white/80 px-3 py-1 text-[11px] font-bold transition-colors hover:bg-white"
        >
          <RefreshCw className="h-3 w-3" aria-hidden="true" />
          <span>{retryLabel}</span>
        </button>
      )}
    </div>
  );
}
