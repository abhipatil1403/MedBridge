"use client";
import {UiCopy} from "@/components/ui-copy";
import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "@/components/ui-icons";
export function SearchableSelect({
  label,
  name,
  value,
  onChange,
  options,
  placeholder = "Select",
  disabled = false,
  required = false,
  displayValue,
}: {
  label: string;
  name?: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string; search?: string }[];
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  displayValue?: string;
}) {
  const [open, setOpen] = useState(false),
    [query, setQuery] = useState("");
  const ref = useRef<HTMLDivElement>(null),
    input = useRef<HTMLInputElement>(null),
    id = useId();
  const shown = options.filter((o) =>
    (o.label + " " + o.value + " " + (o.search || ""))
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  useEffect(() => {
    if (open) input.current?.focus();
  }, [open]);
  return (
    <div ref={ref} className="relative min-w-0">
      <input type="hidden" name={name} value={value} />
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={id + "-options"}
        className="editorial-field flex items-center justify-between gap-2 text-start"
        onClick={() => {
          setOpen(!open);
          setQuery("");
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
        }}
      >
        <span className="min-w-0 truncate">
          {displayValue ||
            options.find((o) => o.value === value)?.label ||
            placeholder}
          {required && !value ? " *" : ""}
        </span>
        <ChevronDown size={14} className="shrink-0" aria-hidden="true" />
      </button>
      {open && (
        <div
          className="absolute top-full z-[80] mt-2 w-full min-w-[220px] rounded-2xl border border-slate-200 bg-white p-2 shadow-lg"
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setOpen(false);
              document.getElementById(id)?.focus();
            }
          }}
        >
          <div className="mb-2 flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2">
            <Search size={16} />
            <input
              ref={input}
              type="search"
              autoComplete="off"
              spellCheck={false}
              aria-label={"Search " + label}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="min-w-0 w-full bg-transparent text-base outline-none"
              placeholder={"Search " + label.toLowerCase()}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  (
                    document
                      .getElementById(id + "-options")
                      ?.querySelector("button") as HTMLButtonElement
                  )?.focus();
                }
              }}
            />
          </div>
          <div
            id={id + "-options"}
            role="listbox"
            aria-label={label}
            className="max-h-60 overflow-y-auto overscroll-contain"
          >
            {shown.map((o) => (
              <button
                key={o.value}
                type="button"
                role="option"
                aria-selected={value === o.value}
                className={
                  "flex min-h-10 w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-start text-sm hover:bg-[#edf4ef] " +
                  (value === o.value ? "bg-[#edf4ef] text-[#0b5c4c]" : "")
                }
                onClick={() => {
                  onChange(o.value);
                  setOpen(false);
                  document.getElementById(id)?.focus();
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                    e.preventDefault();
                    const next = (
                      e.key === "ArrowDown"
                        ? e.currentTarget.nextElementSibling
                        : e.currentTarget.previousElementSibling
                    ) as HTMLButtonElement | null;
                    next?.scrollIntoView({ block: "nearest" });
                    next?.focus();
                  }
                }}
              >
                {o.label}
                {value === o.value && <Check size={16} />}
              </button>
            ))}
            {!shown.length && (
              <p className="p-3 text-sm text-slate-500">
                <UiCopy value="No matches. Try a country name or code."/>
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
