import React from "react";
import { Inbox } from "lucide-react";

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  compact?: boolean;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  compact = false,
  className = "",
}: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-[var(--radius-lg)] border border-dashed border-[var(--color-divider-strong)] bg-[var(--color-surface-subtle)] text-center ${
        compact ? "px-4 py-6" : "px-6 py-10"
      } ${className}`}
    >
      <div
        className={`flex items-center justify-center rounded-full bg-[var(--color-mint-band)] text-[var(--color-emerald-text)] ${
          compact ? "mb-2 h-9 w-9" : "mb-3 h-11 w-11"
        }`}
      >
        {icon ?? <Inbox className={compact ? "h-4 w-4" : "h-5 w-5"} aria-hidden="true" />}
      </div>
      <h3 className="text-sm font-bold text-[var(--color-text-primary)]">
        {title}
      </h3>
      {description && (
        <p className="mt-1 max-w-sm text-xs leading-relaxed text-[var(--color-text-secondary)]">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
