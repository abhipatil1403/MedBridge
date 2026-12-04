"use client";

import { useState, useRef, useEffect, useId } from "react";
import {
  useCurrency,
  CURRENCIES,
  SupportedCurrency,
} from "@/context/currency-context";
import { CurrencyFlag } from "./currency-flag";
import { ChevronDown, Check } from "lucide-react";

export function CurrencySelector({ className = "" }: { className?: string }) {
  const { selectedCurrency, setCurrency, currentMeta, rates } = useCurrency();
  const [open, setOpen] = useState(false);
  const optionsId = useId();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1 sm:gap-1.5 h-8 px-2.5 rounded-full border border-slate-200/80 hover:border-[#0B5C4C] bg-white text-sm font-medium text-[#0B1F3A] whitespace-nowrap transition focus:outline-none cursor-pointer shrink-0"
        title="Select Display Currency"
        aria-label="Currency Selector"
        aria-expanded={open}
        aria-controls={optionsId}
      >
        <CurrencyFlag key={currentMeta.code} code={currentMeta.code} />
        <span className="font-medium text-sm">{currentMeta.code}</span>

        <ChevronDown strokeWidth={1.35} className="w-3 h-3 text-slate-500" />
      </button>

      {open && (
        <div
          id={optionsId}
          className="absolute top-full right-0 mt-2 w-48 sm:w-52 max-w-[calc(100vw-24px)] bg-white rounded-2xl shadow-sm border border-[#e5e7eb] p-2 z-50 animate-in fade-in zoom-in-95 duration-150"
        >
          <div className="max-h-64 overflow-y-auto py-1 space-y-0.5">
            {CURRENCIES.map((curr) => {
              const isSelected = curr.code === selectedCurrency;
              const rate = rates[curr.code] || 1.0;
              return (
                <button
                  key={curr.code}
                  type="button"
                  onClick={() => {
                    setCurrency(curr.code as SupportedCurrency);
                    setOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs flex items-center justify-between transition ${
                    isSelected
                      ? "bg-[#f0fdfa] text-[#0B5C4C] font-medium border border-[#0B5C4C]/20"
                      : "hover:bg-slate-50 text-slate-700"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CurrencyFlag code={curr.code} />
                    <div className="truncate">
                      <div className="font-medium flex items-center gap-1">
                        <span>{curr.code}</span>
                        <span className="text-slate-400 font-normal">
                          ({curr.symbol})
                        </span>
                      </div>
                      <div className="text-xs text-slate-400 truncate">
                        {curr.country}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    {curr.code !== "USD" && (
                      <span className="text-xs text-slate-400 font-mono">
                        1$={rate.toFixed(1)}
                      </span>
                    )}
                    {isSelected && (
                      <Check
                        strokeWidth={1.35}
                        className="w-3.5 h-3.5 text-[#0B5C4C]"
                      />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
          <div className="pt-1.5 mt-1 border-t border-slate-200/80 text-xs text-slate-400 text-center">
            Estimates in your preferred currency.
          </div>
        </div>
      )}
    </div>
  );
}
