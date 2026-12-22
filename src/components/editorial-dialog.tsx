"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "@/components/ui-icons";
let locks = 0;
let previousOverflow = "";
let previousGutter = "";
export function EditorialDialog({
  open,
  onClose,
  title,
  children,
  wide = false,
  drawer = false,
  busy = false,
  hideHeader = false,
  widthClass,
  keepMounted = false,
  fullScreen = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  wide?: boolean;
  drawer?: boolean;
  busy?: boolean;
  hideHeader?: boolean;
  widthClass?: string;
  keepMounted?: boolean;
  fullScreen?: boolean;
}) {
  const {t:uiLabel}=useInterfaceLanguage();
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const opened = useRef(false);
  if (open) opened.current = true;
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    if (locks++ === 0) {
      // Lock the viewport, not the body: body overflow changes the scroll
      // container used by sticky portal sidebars on an already-scrolled page.
      previousOverflow = document.documentElement.style.overflow;
      previousGutter = document.documentElement.style.scrollbarGutter;
      if (window.innerWidth > document.documentElement.clientWidth)
        document.documentElement.style.scrollbarGutter = "stable";
      document.documentElement.style.overflow = "hidden";
    }
    const frame = requestAnimationFrame(() => ref.current?.focus({ preventScroll: true }));
    const key = (event: KeyboardEvent) => {
      if (!ref.current?.contains(document.activeElement)) return;
      if (event.key === "Escape" && !busy) {
        event.preventDefault();
        event.stopPropagation();
        closeRef.current();
      }
      if (event.key === "Tab") {
        const focusable = [
          ...ref.current.querySelectorAll<HTMLElement>(
            'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]',
          ),
        ].filter((el) => el.getClientRects().length);
        const first = focusable[0],
          last = focusable.at(-1);
        if (!first) {
          event.preventDefault();
          return;
        }
        if (
          event.shiftKey &&
          (document.activeElement === first ||
            document.activeElement === ref.current)
        ) {
          event.preventDefault();
          last?.focus();
        } else if (
          !event.shiftKey &&
          (document.activeElement === last ||
            document.activeElement === ref.current)
        ) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", key);
      if (--locks === 0) {
        document.documentElement.style.overflow = previousOverflow;
        document.documentElement.style.scrollbarGutter = previousGutter;
      }
      previous?.focus({ preventScroll: true });
    };
  }, [open, busy]);
  if (
    (!open && (!keepMounted || !opened.current)) ||
    typeof document === "undefined"
  )
    return null;
  return createPortal(
    <div
      style={!open ? { display: "none" } : undefined}
      aria-hidden={!open}
      className={
        "fixed inset-0 z-[100] flex " +
        (fullScreen ? "bg-white " : "bg-slate-950/30 p-3 sm:p-6 ") +
        (drawer ? "justify-end" : "items-center justify-center")
      }
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={hideHeader ? undefined : id}
        aria-label={hideHeader ? title : undefined}
        className={
          "editorial-dialog flex max-h-full w-full flex-col overflow-hidden bg-white outline-none " +
          (fullScreen
            ? "editorial-dialog-fullscreen h-full "
            : "rounded-2xl border border-slate-200/80 shadow-sm ") +
          (widthClass ||
            (fullScreen
              ? "max-w-none"
              : drawer
                ? "max-w-md"
                : wide
                  ? "max-w-6xl"
                  : "max-w-xl"))
        }
      >
        {!hideHeader && (
          <header className="flex shrink-0 items-center justify-between gap-4 border-b border-slate-200/80 px-6 py-4">
            <h2
              id={id}
              className="text-xl font-medium tracking-tight text-[#0B1F3A]"
            >
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              aria-label={uiLabel("Close dialog")}
              className="rounded-full p-2 text-slate-500 hover:bg-slate-50 disabled:opacity-40"
            >
              <X size={20} strokeWidth={1.35} />
            </button>
          </header>
        )}
        <div className={"min-h-0 overflow-y-auto " + (hideHeader ? "" : "p-6")}>
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
}
