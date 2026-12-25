"use client";

import React from "react";
import Link from "next/link";
import { Calendar, Home, MoreHorizontal, Radio, Trophy } from "lucide-react";

export type BottomNavKey = "home" | "matches" | "series" | "stream" | "more";

export interface BottomNavItem {
  key: BottomNavKey;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
}

const DEFAULT_NAV_ITEMS: BottomNavItem[] = [
  { key: "home", label: "Home", href: "/", icon: Home },
  { key: "matches", label: "Matches", href: "/matches", icon: Calendar },
  { key: "series", label: "Series", href: "/series", icon: Trophy },
  { key: "stream", label: "Stream", href: "/stream", icon: Radio },
  { key: "more", label: "More", href: "/more", icon: MoreHorizontal },
];

export interface BottomNavProps {
  activeKey: BottomNavKey;
  items?: BottomNavItem[];
  onSelect?: (key: BottomNavKey) => void;
  className?: string;
}

export function BottomNav({
  activeKey,
  items = DEFAULT_NAV_ITEMS,
  onSelect,
  className = "",
}: BottomNavProps) {
  return (
    <nav
      aria-label="Primary navigation"
      className={`fixed inset-x-0 bottom-0 z-40 border-t border-[var(--color-divider)] bg-[var(--color-canvas)] pb-[env(safe-area-inset-bottom)] ${className}`}
    >
      <ul className="mx-auto grid h-[var(--bottom-nav-height)] max-w-[var(--app-max-width)] grid-cols-5">
        {items.map((item) => {
          const isActive = item.key === activeKey;
          const Icon = item.icon;
          return (
            <li key={item.key} className="flex">
              <Link
                href={item.href}
                onClick={onSelect ? () => onSelect(item.key) : undefined}
                aria-current={isActive ? "page" : undefined}
                className={`relative flex w-full flex-col items-center justify-center gap-1 px-1 text-[11px] font-semibold transition-colors ${
                  isActive
                    ? "bg-[var(--color-mint-band)] text-[var(--color-emerald-text)]"
                    : "text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-text-primary)]"
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 top-0 h-[3px] bg-[var(--color-emerald)]"
                  />
                )}
                <Icon className="h-5 w-5" aria-hidden={true} />
                <span className="truncate leading-none">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
