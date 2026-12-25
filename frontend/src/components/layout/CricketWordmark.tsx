import React from "react";

export interface CricketWordmarkProps {
  variant?: "dark" | "light";
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_MAP = {
  sm: { text: "text-lg", icon: "h-4 w-4" },
  md: { text: "text-2xl", icon: "h-5 w-5" },
  lg: { text: "text-3xl", icon: "h-6 w-6" },
};

/**
 * Brand wordmark rendering "Krickbuzz" with an emerald green checkmark "k" accent
 * and a high-contrast "LIVE" pill.
 */
export function CricketWordmark({
  variant = "dark",
  size = "md",
  className = "",
}: CricketWordmarkProps) {
  const { text, icon } = SIZE_MAP[size];
  const baseColor =
    variant === "light" ? "text-white" : "text-[var(--color-navy-header)]";

  return (
    <span
      className={`inline-flex items-baseline font-extrabold tracking-tight select-none ${text} ${baseColor} ${className}`}
      aria-label="Krickbuzz Live"
    >
      <span>Kric</span>
      <span className="relative inline-flex items-center text-[var(--color-emerald)]">
        <svg
          viewBox="0 0 24 24"
          className={`${icon} -mx-0.5 translate-y-[2px]`}
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M5 3v18M5 13.5l7.5-7.5M10.5 11.5l6.5 8.5M13.5 13l5.5-7"
            stroke="#00B14F"
            strokeWidth="3.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span className="sr-only">k</span>
      </span>
      <span>buzz</span>
      <span className="ml-1.5 rounded-full bg-[var(--color-emerald)] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-[var(--color-navy-header)]">
        LIVE
      </span>
    </span>
  );
}
