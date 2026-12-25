import React from "react";

export type CountdownChipTone = "green" | "navy" | "gold";

export interface CountdownChipItem {
  value: string | number;
  label: string;
  tone?: CountdownChipTone;
}

export interface CountdownChipsProps {
  items: readonly CountdownChipItem[];
  className?: string;
}

const DEFAULT_TONE_ORDER: CountdownChipTone[] = ["green", "navy", "gold"];

const TONE_CLASSES: Record<CountdownChipTone, string> = {
  green:
    "bg-[var(--color-chip-green)] text-[var(--color-chip-green-text)]",
  navy: "bg-[var(--color-chip-navy)] text-[var(--color-chip-navy-text)]",
  gold: "bg-[var(--color-chip-gold)] text-[var(--color-chip-gold-text)]",
};

export function CountdownChips({ items, className = "" }: CountdownChipsProps) {
  return (
    <div
      aria-label="Countdown"
      className={`flex flex-wrap items-center gap-1.5 ${className}`}
    >
      {items.map((item, idx) => {
        const tone =
          item.tone ?? DEFAULT_TONE_ORDER[idx % DEFAULT_TONE_ORDER.length]!;
        return (
          <span
            key={`${item.label}-${idx}`}
            className={`tabular-nums inline-flex items-baseline gap-1 rounded-[var(--radius-sm)] px-2 py-1 text-xs font-bold leading-none ${TONE_CLASSES[tone]}`}
          >
            <span>{item.value}</span>
            <span className="text-[10px] font-semibold uppercase tracking-wide opacity-90">
              {item.label}
            </span>
          </span>
        );
      })}
    </div>
  );
}
