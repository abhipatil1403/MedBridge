"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import { TranslatedText } from "@/components/translated-text";

import { useState, useRef, useEffect, useLayoutEffect, useId } from "react";
import { useCurrency, CURRENCIES } from "@/context/currency-context";
import { CurrencyFlag } from "./currency-flag";
import { ChevronDown, Check } from "@/components/ui-icons";

export function CurrencySelector({
  className = "",
  placement = "auto",
}: {
  className?: string;
  placement?: "auto" | "up" | "down";
}) {
  const {t:uiLabel}=useInterfaceLanguage();
  const { selectedCurrency, setCurrency, currentMeta, rates } = useCurrency();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const optionsId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [menuOffset, setMenuOffset] = useState(0);
  const [opensUp, setOpensUp] = useState(placement === "up");
  const [availableHeight, setAvailableHeight] = useState(352);
  useLayoutEffect(() => {
    if (!open) return;
    const fit = () => {
      const rect = menuRef.current?.getBoundingClientRect();
      const anchor = containerRef.current?.getBoundingClientRect();
      if (!rect || !anchor) return;
      const boundary = containerRef.current
        ?.closest(".ai-workspace")
        ?.getBoundingClientRect();
      const above = anchor.top - (boundary?.top || 0);
      const below = (boundary?.bottom || window.innerHeight) - anchor.bottom;
      const up =
        placement === "up" ||
        (placement === "auto" &&
          below < Math.min(400, rect.height) &&
          above > below);
      setOpensUp(up);
      setAvailableHeight(
        Math.max(80, Math.min(352, (up ? above : below) - 70)),
      );
      const naturalLeft =
        document.documentElement.dir === "rtl"
          ? anchor.left
          : anchor.right - rect.width;
      const left = Math.max(
        12,
        Math.min(naturalLeft, window.innerWidth - 12 - rect.width),
      );
      setMenuOffset(left - naturalLeft);
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [open, placement]);
  useEffect(() => {
    if (open)
      containerRef.current
        ?.querySelector<HTMLButtonElement>(
          '[role="menuitemradio"][aria-checked="true"]',
        )
        ?.focus();
  }, [open]);
  const close = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };
  const formatRate = new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  });

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={`relative ${className}`}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            setOpen(true);
          } else if (event.key === "Escape") close();
        }}
        onClick={() => setOpen(!open)}
        className="header-control"
        title={uiLabel("Select Display Currency")}
        aria-label={uiLabel("Currency Selector")}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={optionsId}
      >
        <CurrencyFlag key={currentMeta.code} code={currentMeta.code} />
        <span className="font-medium">{currentMeta.code}</span>

        <ChevronDown size={14} aria-hidden="true" />
      </button>

      {open && (
        <div
          ref={menuRef}
          className={"currency-menu" + (opensUp ? " opens-up" : "")}
          style={{ transform: `translateX(${menuOffset}px)` }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              event.stopPropagation();
              close();
              return;
            }
            if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key))
              return;
            event.preventDefault();
            const items = Array.from(
              event.currentTarget.querySelectorAll<HTMLButtonElement>(
                '[role="menuitemradio"]',
              ),
            );
            const index = items.indexOf(
              document.activeElement as HTMLButtonElement,
            );
            const next =
              event.key === "Home"
                ? 0
                : event.key === "End"
                  ? items.length - 1
                  : (index +
                      (event.key === "ArrowDown" ? 1 : items.length - 1)) %
                    items.length;
            items[next]?.focus();
          }}
        >
          <div className="currency-menu-heading" role="presentation">
            <span>
              <TranslatedText text={"Currency"} />
            </span>
            <span>
              <TranslatedText text={"1 USD equals"} />
            </span>
          </div>
          <div
            id={optionsId}
            className="currency-menu-options control-menu-scroll"
            style={{ maxHeight: availableHeight }}
            role="menu"
            aria-label={uiLabel("Display currency")}
          >
            <input
              aria-label={uiLabel("Search currencies")}
              placeholder={uiLabel("Search currency or country")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="editorial-field mb-2"
              onKeyDown={(e) => {
                if (!["Escape", "ArrowDown", "ArrowUp"].includes(e.key))
                  e.stopPropagation();
              }}
            />
            {CURRENCIES.filter((c) =>
              [c.code, c.country, c.label]
                .join(" ")
                .toLowerCase()
                .includes(query.toLowerCase()),
            ).map((curr) => {
              const selected = curr.code === selectedCurrency;
              const rate = curr.code === "USD" ? 1 : rates[curr.code];
              return (
                <button
                  key={curr.code}
                  type="button"
                  role="menuitemradio"
                  aria-checked={selected}
                  tabIndex={-1}
                  className="currency-option"
                  onClick={() => {
                    setCurrency(curr.code);
                    void fetch("/api/profile/preferences", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ currency: curr.code }),
                      keepalive: true,
                    }).catch(() => {});
                    close();
                  }}
                >
                  <CurrencyFlag code={curr.code} />
                  <span className="currency-option-name">
                    <span>
                      {curr.code}{" "}
                      <span className="currency-symbol">{curr.symbol}</span>
                    </span>
                    <small title={curr.country}>{curr.country}</small>
                  </span>
                  <span className="currency-option-rate">
                    {Number.isFinite(rate) && rate > 0
                      ? formatRate.format(rate)
                      : "—"}
                  </span>
                  <span className="currency-option-check" aria-hidden="true">
                    {selected && <Check size={16} strokeWidth={1.7} />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
