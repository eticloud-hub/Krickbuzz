import React from "react";

const LIGHT_BG_SET = new Set(["#D9A441", "#00B14F", "#00A846", "#94A3B8"]);

export interface EntityAvatarProps {
  label: string;
  color?: string;
  size?: "sm" | "md" | "lg" | "xl";
  shape?: "circle" | "rounded";
  className?: string;
}

const SIZE_CLASSES = {
  sm: "h-8 w-8 text-[10px]",
  md: "h-10 w-10 text-xs",
  lg: "h-14 w-14 text-sm",
  xl: "h-20 w-20 text-lg",
};

function getInitials(label: string): string {
  const parts = label.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 3).toUpperCase();
  return (parts[0]![0]! + parts[parts.length - 1]![0]!).toUpperCase();
}

export function EntityAvatar({
  label,
  color = "#1D3557",
  size = "md",
  shape = "circle",
  className = "",
}: EntityAvatarProps) {
  const textColor = LIGHT_BG_SET.has(color.toUpperCase())
    ? "#0F141E"
    : "#FFFFFF";
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center font-extrabold tracking-tight select-none ${
        shape === "circle" ? "rounded-full" : "rounded-[var(--radius-md)]"
      } ${SIZE_CLASSES[size]} ${className}`}
      style={{ backgroundColor: color, color: textColor }}
    >
      {getInitials(label)}
    </span>
  );
}
