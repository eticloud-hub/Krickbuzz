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
      role="tablist"
      aria-label={ariaLabel}
      className={`no-scrollbar flex w-full items-center gap-1 overflow-x-auto border-b px-2 sm:px-3 ${
        isNavy
          ? "on-dark border-white/10 bg-[var(--color-navy-header)]"
          : "border-[var(--color-divider)] bg-[var(--color-canvas)]"
      } ${className}`}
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
            className={`relative flex shrink-0 items-center gap-1.5 whitespace-nowrap px-3 py-3 text-sm font-semibold transition-colors ${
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
  );
}
