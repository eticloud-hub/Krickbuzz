import React from "react";

export interface LiveBadgeProps {
  label?: string;
  pulse?: boolean;
  className?: string;
}

export function LiveBadge({
  label = "LIVE",
  pulse = true,
  className = "",
}: LiveBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full bg-[var(--color-live-red)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white ${className}`}
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 rounded-full bg-white ${
          pulse ? "animate-pulse" : ""
        }`}
      />
      <span>{label}</span>
    </span>
  );
}
