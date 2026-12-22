"use client";

import {UiCopy} from "@/components/ui-copy";
import React, { useState, useEffect } from "react";
import { useCurrency } from "@/context/currency-context";

export interface PriceDisplayProps {
  amountUsd?: number | null | undefined;
  amount?: number | null | undefined;
  maxAmountUsd?: number | null | undefined;
  maxAmount?: number | null | undefined;
  showBaseUsdHint?: boolean;
  showEstimateNotice?: boolean;
  className?: string;
  subTextClassName?: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
}

export function PriceDisplay({
  amountUsd,
  amount,
  maxAmountUsd,
  maxAmount,
  showBaseUsdHint = false,
  showEstimateNotice = false,
  className = "",
  subTextClassName = "",
  size = "md",
}: PriceDisplayProps) {
  const { selectedCurrency, formatRange, currentMeta } = useCurrency();
  const [mounted, setMounted] = useState(false);

  const finalAmount = amountUsd ?? amount;
  const finalMax = maxAmountUsd ?? maxAmount;

  useEffect(() => {
    setMounted(true);
  }, []);

  if (finalAmount == null || isNaN(finalAmount)) {
    return (
      <span className={`text-slate-400 font-normal ${className}`}><UiCopy value="Inquire"/></span>
    );
  }

  // Safe SSR fallback to avoid hydration mismatch
  if (!mounted) {
    const rawDisplay =
      finalMax && finalMax > finalAmount
        ? `$${finalAmount.toLocaleString()} – $${finalMax.toLocaleString()}`
        : `$${finalAmount.toLocaleString()}`;
    return <span className={className}>{rawDisplay} USD</span>;
  }

  const formattedPrice = formatRange(finalAmount, finalMax);

  // Size typography classes
  const sizeClasses = {
    xs: "text-xs font-medium",
    sm: "text-sm font-medium",
    md: "text-base font-medium",
    lg: "text-lg sm:text-xl font-medium",
    xl: "text-2xl sm:text-3xl font-medium",
  }[size];

  const isNonUsd = selectedCurrency !== "USD";
  const usdReference =
    finalMax && finalMax > finalAmount
      ? `$${finalAmount.toLocaleString()} – $${finalMax.toLocaleString()} USD`
      : `$${finalAmount.toLocaleString()} USD`;

  return (
    <span className="inline-flex flex-col leading-tight">
      <span className={`${sizeClasses} ${className}`}>
        {formattedPrice}{" "}
        <span className="text-[0.75em] font-medium text-slate-500 uppercase tracking-wider">
          {currentMeta.code}
        </span>
      </span>

      {isNonUsd && showBaseUsdHint && (
        <span
          className={`text-xs text-slate-400 font-medium ${subTextClassName}`}
        >
          ≈ {usdReference}
        </span>
      )}

      {showEstimateNotice && (
        <span className="text-xs text-amber-700/80 font-medium block">
          <UiCopy value="*Non-binding indicative estimate"/>
        </span>
      )}
    </span>
  );
}
