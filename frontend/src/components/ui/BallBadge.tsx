import React from "react";
import type { ExtraType } from "@/types/contract";

export type BallOutcomeSize = "sm" | "md" | "lg";

export interface BallBadgeProps {
  label: string;
  runsBatter?: number;
  runsExtra?: number;
  extraType?: ExtraType;
  isWicket?: boolean;
  size?: BallOutcomeSize;
  className?: string;
}

const SIZE_CLASSES: Record<BallOutcomeSize, string> = {
  sm: "h-6 w-6 text-[10px]",
  md: "h-8 w-8 text-xs",
  lg: "h-10 w-10 text-sm",
};

interface BadgeStyle {
  bg: string;
  text: string;
  description: string;
}

function resolveBallStyle({
  label,
  runsBatter,
  extraType,
  isWicket,
}: Pick<BallBadgeProps, "label" | "runsBatter" | "extraType" | "isWicket">): BadgeStyle {
  const normalized = label.trim().toUpperCase();

  if (isWicket || normalized === "W" || normalized.endsWith("W")) {
    return {
      bg: "bg-[var(--color-ball-wicket)]",
      text: "text-[var(--color-ball-wicket-text)]",
      description: "Wicket",
    };
  }

  if (runsBatter === 6 || normalized === "6") {
    return {
      bg: "bg-[var(--color-ball-six)]",
      text: "text-[var(--color-ball-six-text)]",
      description: "Six",
    };
  }

  if (runsBatter === 4 || normalized === "4") {
    return {
      bg: "bg-[var(--color-ball-four)]",
      text: "text-[var(--color-ball-four-text)]",
      description: "Four",
    };
  }

  const extraLabel =
    extraType === "wide"
      ? "Wide"
      : extraType === "no_ball"
        ? "No ball"
        : extraType === "bye"
          ? "Bye"
          : extraType === "leg_bye"
            ? "Leg bye"
            : null;

  return {
    bg: "bg-[var(--color-ball-neutral)]",
    text: "text-[var(--color-ball-neutral-text)]",
    description: extraLabel ? `${extraLabel} (${label})` : `${label} runs`,
  };
}

export function BallBadge({
  label,
  runsBatter,
  extraType,
  isWicket,
  size = "md",
  className = "",
}: BallBadgeProps) {
  const style = resolveBallStyle({ label, runsBatter, extraType, isWicket });

  return (
    <span
      role="img"
      aria-label={style.description}
      title={style.description}
      className={`tabular-nums inline-flex shrink-0 items-center justify-center rounded-full font-bold leading-none ${SIZE_CLASSES[size]} ${style.bg} ${style.text} ${className}`}
    >
      {label}
    </span>
  );
}
