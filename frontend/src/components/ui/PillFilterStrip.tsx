"use client";

import React from "react";

export interface PillFilterItem<T extends string = string> {
  key: T;
  label: string;
  count?: number;
}

export interface PillFilterStripProps<T extends string = string> {
  items: readonly PillFilterItem<T>[];
  activeKey: T;
  onChange: (key: T) => void;
  ariaLabel?: string;
  className?: string;
}

export function PillFilterStrip<T extends string = string>({
  items,
  activeKey,
  onChange,
  ariaLabel = "Filter options",
  className = "",
}: PillFilterStripProps<T>) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={`no-scrollbar flex w-full items-center gap-2 overflow-x-auto border-b border-[var(--color-mint-border)] bg-[var(--color-mint-band)] px-3 py-2.5 sm:px-4 ${className}`}
    >
      {items.map((item) => {
        const isActive = item.key === activeKey;
        return (
          <button
            key={item.key}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange(item.key)}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              isActive
                ? "border-[var(--color-emerald-dark)] bg-[var(--color-emerald-dark)] text-white shadow-xs"
                : "border-[var(--color-mint-border)] bg-[var(--color-canvas)] text-[var(--color-text-primary)] hover:border-[var(--color-emerald)]"
            }`}
          >
            <span>{item.label}</span>
            {item.count !== undefined && (
              <span
                className={`tabular-nums rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                  isActive
                    ? "bg-white/20 text-white"
                    : "bg-[var(--color-mint-band)] text-[var(--color-emerald-text)]"
                }`}
              >
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
