"use client";

import React from "react";
import type { LucideIcon } from "@/components/ui-icons";

/**
 * Hairline UI Icon Wrapper
 * Enforces thin precision 1.35px line stroke across the platform.
 */
export function HairlineIcon({
  icon: Icon,
  variant = "inline",
  className = "",
}: {
  icon: LucideIcon;
  variant?: "inline" | "nav" | "lg";
  className?: string;
}) {
  const sizeClass =
    variant === "nav" ? "h-5 w-5" : variant === "lg" ? "h-6 w-6" : "h-4 w-4";
  return (
    <Icon strokeWidth={1.35} className={`${sizeClass} shrink-0 ${className}`} />
  );
}

/**
 * Hairline Surface Card (`rounded-xl border border-slate-200/80 bg-white`)
 */
export function HairlineCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-xl border border-slate-200/80 bg-white ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * Hairline Status / Verification Badge (`rounded-md`)
 */
export function HairlineBadge({
  children,
  tone = "neutral",
  className = "",
}: {
  children: React.ReactNode;
  tone?: "emerald" | "navy" | "gold" | "neutral" | "rose";
  className?: string;
}) {
  const toneStyles: Record<string, string> = {
    emerald: "bg-[#0B5C4C]/8 text-[#0B5C4C] border-[#0B5C4C]/25",
    navy: "bg-[#0B1F3A]/8 text-[#0B1F3A] border-[#0B1F3A]/20",
    gold: "bg-[#D99B26]/10 text-[#9A6B11] border-[#D99B26]/35",
    neutral: "bg-slate-100/80 text-slate-700 border-slate-200/80",
    rose: "bg-rose-50 text-rose-700 border-rose-200",
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold tracking-tight ${toneStyles[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

/**
 * Compact Scannable Metric Chip
 */
export function MetricChip({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon?: LucideIcon;
}) {
  return (
    <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white px-2.5 py-1 text-xs">
      {Icon && (
        <Icon strokeWidth={1.35} className="h-3.5 w-3.5 text-[#0B5C4C]" />
      )}
      <span className="font-medium text-[#0B1F3A] tabular-nums">{value}</span>
      <span className="text-slate-500">{label}</span>
    </div>
  );
}
