"use client";

import React from "react";

export interface UnderlineTabItem<T extends string = string> {
  key: T;
  label: string;
  badge?: string | number;
}

export interface UnderlineTabsProps<T extends string = string> {
  tabs: readonly UnderlineTabItem<T>[];
  activeKey: T;
  onChange: (key: T) => void;
  ariaLabel?: string;
  variant?: "light" | "navy";
  className?: string;
}

export function UnderlineTabs<T extends string = string>({
  tabs,
  activeKey,
  onChange,
  ariaLabel = "Section tabs",
  variant = "light",
  className = "",
}: UnderlineTabsProps<T>) {
  const isNavy = variant === "navy";

  return (
    <div
      className={`relative ${
        isNavy
          ? "on-dark border-b border-white/10 bg-[var(--color-navy-header)]"
          : "border-b border-[var(--color-divider)] bg-[var(--color-canvas)]"
      } ${className}`}
    >
      <div
        role="tablist"
        aria-label={ariaLabel}
        className="no-scrollbar flex w-full items-center gap-0.5 overflow-x-auto px-2 pr-8 sm:gap-1 sm:px-3 sm:pr-3"
      >
        {tabs.map((tab) => {
          const isActive = tab.key === activeKey;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onChange(tab.key)}
              className={`relative flex shrink-0 items-center gap-1.5 whitespace-nowrap px-2.5 py-3 text-[13px] font-semibold transition-colors sm:px-3 sm:text-sm ${
                isNavy
                  ? isActive
                    ? "text-white"
                    : "text-[var(--color-text-on-navy-muted)] hover:text-white"
                  : isActive
                    ? "text-[var(--color-emerald-text)]"
                    : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
              }`}
            >
              <span>{tab.label}</span>
              {tab.badge !== undefined && (
                <span
                  className={`tabular-nums rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                    isActive
                      ? isNavy
                        ? "bg-[var(--color-emerald)] text-[var(--color-navy-header)]"
                        : "bg-[var(--color-mint-band)] text-[var(--color-emerald-text)]"
                      : isNavy
                        ? "bg-white/15 text-white"
                        : "bg-[var(--color-surface-subtle)] text-[var(--color-text-secondary)]"
                  }`}
                >
                  {tab.badge}
                </span>
              )}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-2 bottom-0 h-[3px] rounded-t-full bg-[var(--color-emerald)]"
                />
              )}
            </button>
          );
        })}
      </div>
      {/* Subtle right-edge scroll cue on narrow viewports */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0 right-0 flex w-7 items-center justify-end pr-1.5 sm:hidden ${
          isNavy
            ? "bg-gradient-to-l from-[var(--color-navy-header)] via-[var(--color-navy-header)]/85 to-transparent text-white/70"
            : "bg-gradient-to-l from-[var(--color-canvas)] via-[var(--color-canvas)]/85 to-transparent text-[var(--color-text-secondary)]"
        }`}
      >
        <span className="text-xs font-bold leading-none">›</span>
      </span>
    </div>
  );
}
