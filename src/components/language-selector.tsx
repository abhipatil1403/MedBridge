"use client";
import { FeedbackMessage } from "@/components/feedback";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Languages, Check, ChevronDown } from "@/components/ui-icons";
import { useLanguage } from "@/context/language-context";
import { languages } from "@/lib/languages";
export function LanguageSelector() {
  const { language, setLanguage, pending, error, t } = useLanguage(),
    [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null),
    trigger = useRef<HTMLButtonElement>(null),
    id = useId();
  const menu = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState(0);
  useLayoutEffect(() => {
    if (!open) return;
    const fit = () => {
      const anchor = ref.current?.getBoundingClientRect(),
        rect = menu.current?.getBoundingClientRect();
      if (!anchor || !rect) return;
      const natural =
        document.documentElement.dir === "rtl"
          ? anchor.left
          : anchor.right - rect.width;
      setOffset(
        Math.max(12, Math.min(natural, innerWidth - 12 - rect.width)) - natural,
      );
    };
    fit();
    addEventListener("resize", fit);
    return () => removeEventListener("resize", fit);
  }, [open, language]);
  useEffect(() => {
    const outside = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, []);
  useEffect(() => {
    if (open)
      ref.current
        ?.querySelector<HTMLButtonElement>('[aria-checked="true"]')
        ?.focus();
  }, [open]);
  const close = () => {
    setOpen(false);
    trigger.current?.focus();
  };
  return (
    <div
      ref={ref}
      className="relative"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={trigger}
        type="button"
        className="header-control language-trigger"
        aria-label={t("Language")}
        aria-haspopup="menu"
        aria-controls={id}
        aria-expanded={open}
        disabled={pending}
        onClick={() => setOpen(!open)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
          }
        }}
      >
        <Languages size={16} aria-hidden="true" />
        <span className="language-code" translate="no">
          {language.toUpperCase()}
        </span>
        <ChevronDown size={14} aria-hidden="true" />
      </button>
      {open && (
        <div
          ref={menu}
          style={{ transform: `translateX(${offset}px)` }}
          className="language-menu control-menu-scroll"
          id={id}
          role="menu"
          aria-label={t("Choose language")}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              close();
              return;
            }
            if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key))
              return;
            e.preventDefault();
            const items = Array.from(
              e.currentTarget.querySelectorAll<HTMLButtonElement>(
                '[role="menuitemradio"]',
              ),
            );
            const i = items.indexOf(
              document.activeElement as HTMLButtonElement,
            );
            items[
              e.key === "Home"
                ? 0
                : e.key === "End"
                  ? items.length - 1
                  : (i + (e.key === "ArrowDown" ? 1 : items.length - 1)) %
                    items.length
            ]?.focus();
          }}
        >
          <p className="px-3 py-2 text-xs text-slate-500">
            {t("Choose language")}
          </p>
          {languages.map((l) => (
            <button
              key={l.code}
              type="button"
              role="menuitemradio"
              aria-checked={language === l.code}
              tabIndex={-1}
              className="language-option"
              disabled={pending}
              onClick={async () => {
                await setLanguage(l.code);
                void fetch("/api/profile/preferences", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ language: l.code }),
                  keepalive: true,
                }).catch(() => {});
                close();
              }}
            >
              <span>
                <span lang={l.code} translate="no">
                  {l.native}
                </span>
                <small>{l.name}</small>
              </span>
              <span aria-hidden="true">
                {language === l.code && <Check size={16} />}
              </span>
            </button>
          ))}
        </div>
      )}
      {error && (
        <FeedbackMessage
          role="alert"
          className="absolute end-0 top-full z-50 mt-2 w-64 rounded-xl border border-rose-200 bg-white p-3 text-xs text-rose-700"
          inline
        >
          {error}
        </FeedbackMessage>
      )}
    </div>
  );
}
