"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Bell, Search } from "lucide-react";

export interface AppHeaderProps {
  title: React.ReactNode;
  subtitle?: string;
  showBack?: boolean;
  onBack?: () => void;
  backFallback?: string;
  showSearch?: boolean;
  onSearch?: () => void;
  showNotifications?: boolean;
  onNotifications?: () => void;
  notificationCount?: number;
  notificationActive?: boolean;
  rightSlot?: React.ReactNode;
  className?: string;
}

export function AppHeader({
  title,
  subtitle,
  showBack = false,
  onBack,
  backFallback = "/matches",
  showSearch = true,
  onSearch,
  showNotifications = true,
  onNotifications,
  notificationCount = 0,
  notificationActive = false,
  rightSlot,
  className = "",
}: AppHeaderProps) {
  const router = useRouter();

  function handleBackClick() {
    if (onBack) {
      onBack();
      return;
    }
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push(backFallback);
    }
  }

  return (
    <header
      className={`on-dark sticky top-0 z-40 flex h-[var(--header-height)] w-full items-center justify-between gap-2 bg-[var(--color-navy-header)] px-3 text-[var(--color-text-on-navy)] shadow-sm sm:px-4 ${className}`}
    >
      <div className="flex min-w-0 items-center gap-2">
        {showBack && (
          <button
            type="button"
            onClick={handleBackClick}
            aria-label="Go back"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--color-text-on-navy)] transition-colors hover:bg-white/10"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
        <div className="min-w-0">
          <div className="truncate text-base font-bold leading-tight tracking-tight">
            {title}
          </div>
          {subtitle && (
            <p className="truncate text-xs leading-tight text-[var(--color-text-on-navy-muted)]">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {rightSlot}
        {showSearch && (
          <button
            type="button"
            onClick={onSearch}
            aria-label="Search matches, teams, or players"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--color-text-on-navy)] transition-colors hover:bg-white/10"
          >
            <Search className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
        {showNotifications && (
          <button
            type="button"
            onClick={onNotifications}
            aria-pressed={notificationActive}
            aria-label={
              notificationActive
                ? "Disable match wicket alerts"
                : notificationCount > 0
                  ? `Notifications (${notificationCount} unread)`
                  : "Enable match wicket alerts"
            }
            className={`relative inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
              notificationActive
                ? "bg-[var(--color-emerald)]/20 text-[var(--color-emerald)] hover:bg-[var(--color-emerald)]/30"
                : "text-[var(--color-text-on-navy)] hover:bg-white/10"
            }`}
          >
            <Bell className="h-5 w-5" aria-hidden="true" />
            {(notificationCount > 0 || notificationActive) && (
              <span
                aria-hidden="true"
                className="tabular-nums absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--color-live-red)] px-1 text-[10px] font-bold leading-none text-white"
              >
                {notificationCount > 9
                  ? "9+"
                  : notificationCount > 0
                    ? notificationCount
                    : "✓"}
              </span>
            )}
          </button>
        )}
      </div>
    </header>
  );
}
