"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import { TranslatedText, LocalizedInput } from "@/components/translated-text";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { useLanguage } from "@/context/language-context";
import { useRouter } from "next/navigation";
import { VoiceSearchDialog } from "./voice-search-dialog";
import { RotatingSearchHint } from "./rotating-search-hint";
import {
  Search,
  MapPin,
  ChevronDown,
  LoaderCircle,
  Check,
  Mic,
} from "@/components/ui-icons";
import {
  heroDestination,
  matchingSuggestions,
  type SearchSuggestion,
} from "@/lib/hero-search";
export function HeroTriageBar({
  suggestions = [],
}: {
  suggestions?: SearchSuggestion[];
}) {
  const {t:uiLabel}=useInterfaceLanguage();
  const router = useRouter();
  const { t } = useLanguage();
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const [canonicalSearch, setCanonicalSearch] = useState("");
  const [search, setSearch] = useState("");
  const [city, setCity] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [pending, startTransition] = useTransition();

  const formRef = useRef<HTMLFormElement>(null);
  const cityTriggerRef = useRef<HTMLButtonElement>(null);
  const cityListRef = useRef<HTMLDivElement>(null);
  const [cityOpen, setCityOpen] = useState(false);
  const cityOptions = [
    "",
    "Delhi",
    "Gurgaon",
    "Mumbai",
    "Chennai",
    "Bangalore",
    "Hyderabad",
  ];
  const cityMenuId = useId();
  useEffect(() => {
    const outside = (event: PointerEvent) => {
      if (!formRef.current?.contains(event.target as Node)) {
        setOpen(false);
        setCityOpen(false);
      }
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, []);
  useEffect(() => {
    if (cityOpen)
      cityListRef.current
        ?.querySelector<HTMLButtonElement>('[aria-checked="true"]')
        ?.focus();
  }, [cityOpen]);
  const id = useId();
  const matches = matchingSuggestions(
    suggestions.map((s) => ({ ...s, label: t(s.label) })),
    search,
  );
  function choose(label: string) {
    setSearch(label);
    setCanonicalSearch(
      suggestions.find((s) => t(s.label) === label)?.label || label,
    );
    setOpen(false);
    setActive(-1);
  }
  const hints = [
    t("Treatment or specialty"),
    ...matchingSuggestions(suggestions, "")
      .slice(0, 4)
      .map((s) => t(s.label)),
  ];
  return (
    <>
      <form
        ref={formRef}
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          setOpen(false);
          setCityOpen(false);
          const term =
            canonicalSearch ||
            suggestions.find(
              (s) => t(s.label).toLowerCase() === search.trim().toLowerCase(),
            )?.label ||
            search.trim();
          startTransition(() =>
            router.push(heroDestination(term, city, suggestions, t)),
          );
        }}
        className="hero-search"
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) {
            setOpen(false);
            setCityOpen(false);
          }
        }}
      >
        <div
          className={
            "hero-search-query" +
            (!search && !focused && !voiceOpen ? " hero-hints-on" : "")
          }
        >
          <Search size={20} strokeWidth={1.5} aria-hidden="true" />
          <div className="hero-search-entry">
            <LocalizedInput
              value={search}
              onBlur={() => setFocused(false)}
              onFocus={() => {
                setFocused(true);
                setOpen(true);
                setCityOpen(false);
              }}
              onChange={(e) => {
                setSearch(e.target.value);
                setCanonicalSearch("");
                setActive(-1);
                setOpen(true);
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.preventDefault();
                  setOpen(false);
                } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                  e.preventDefault();
                  setOpen(true);
                  setActive((i) =>
                    matches.length
                      ? i < 0
                        ? e.key === "ArrowDown"
                          ? 0
                          : matches.length - 1
                        : (i +
                            (e.key === "ArrowDown" ? 1 : matches.length - 1)) %
                          matches.length
                      : -1,
                  );
                } else if (
                  e.key === "Enter" &&
                  open &&
                  active >= 0 &&
                  matches[active]
                ) {
                  e.preventDefault();
                  choose(matches[active].label);
                }
              }}
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={open}
              aria-controls={id}
              aria-activedescendant={
                open && active >= 0 ? `${id}-${active}` : undefined
              }
              aria-label="Treatment or specialty"
              placeholder="Treatment or specialty"
              autoComplete="off"
            />
            <RotatingSearchHint
              hints={hints}
              visible={!search && !focused && !voiceOpen}
            />
          </div>
          <button
            type="button"
            className="hero-mic-button"
            disabled={pending}
            aria-label={t("Voice search")}
            title={t("Voice search")}
            aria-haspopup="dialog"
            onClick={() => {
              setOpen(false);
              setCityOpen(false);
              setVoiceOpen(true);
            }}
          >
            <Mic size={18} strokeWidth={1.6} />
          </button>
          {open && (
            <div className="hero-search-suggestions">
              <p>
                <TranslatedText
                  text={
                    search.trim()
                      ? "Matching treatments & specialties"
                      : "Popular searches"
                  }
                />
              </p>
              <ul id={id} role="listbox" aria-label={uiLabel("Search suggestions")}>
                {matches.map((option, i) => (
                  <li
                    key={option.label}
                    id={`${id}-${i}`}
                    role="option"
                    aria-selected={active === i}
                  >
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onMouseEnter={() => setActive(i)}
                      onClick={() => choose(option.label)}
                    >
                      <span>{option.label}</span>
                      <small>
                        <TranslatedText text={option.kind || ""} />{" "}
                      </small>
                    </button>
                  </li>
                ))}
              </ul>
              {!matches.length && (
                <div className="hero-search-no-results">
                  <TranslatedText
                    text={"No suggestions found. You can still search for “"}
                  />
                  {search}”.
                </div>
              )}
            </div>
          )}
        </div>
        <div className="hero-search-city">
          <button
            ref={cityTriggerRef}
            type="button"
            className="hero-city-trigger"
            aria-label={`City: ${city || "All cities"}`}
            aria-haspopup="menu"
            aria-expanded={cityOpen}
            aria-controls={cityMenuId}
            onClick={() => {
              setOpen(false);
              setCityOpen(!cityOpen);
            }}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                event.preventDefault();
                setOpen(false);
                setCityOpen(true);
              }
            }}
          >
            <MapPin size={16} strokeWidth={1.5} aria-hidden="true" />
            <span>
              <TranslatedText text={city || "All cities"} />{" "}
            </span>
            <ChevronDown size={14} aria-hidden="true" />
          </button>
          {cityOpen && (
            <div
              ref={cityListRef}
              id={cityMenuId}
              role="menu"
              aria-label={uiLabel("Choose a city")}
              className="hero-city-menu"
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  event.preventDefault();
                  event.stopPropagation();
                  setCityOpen(false);
                  cityTriggerRef.current?.focus();
                  return;
                }
                if (
                  !["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)
                )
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
              <p>
                <TranslatedText text={"Choose your city"} />
              </p>
              {cityOptions.map((option) => (
                <button
                  key={option || "all"}
                  type="button"
                  role="menuitemradio"
                  aria-checked={city === option}
                  tabIndex={-1}
                  onClick={() => {
                    setCity(option);
                    setCityOpen(false);
                    cityTriggerRef.current?.focus();
                  }}
                >
                  <span>
                    <TranslatedText text={option || "All cities"} />{" "}
                  </span>
                  <span aria-hidden="true">
                    {city === option && <Check size={16} strokeWidth={1.7} />}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
        <button
          type="submit"
          disabled={pending}
          className="hero-search-submit"
          aria-busy={pending}
        >
          {pending ? (
            <LoaderCircle
              size={18}
              className="motion-safe:animate-spin"
              aria-label="Searching"
            />
          ) : (
            t("Search")
          )}
        </button>
      </form>
      {voiceOpen && (
        <VoiceSearchDialog
          onClose={() => setVoiceOpen(false)}
          onUse={(text) => {
            setSearch(text);
            setCanonicalSearch("");
            setVoiceOpen(false);
            setOpen(true);
            requestAnimationFrame(() =>
              formRef.current
                ?.querySelector<HTMLInputElement>('input[role="combobox"]')
                ?.focus(),
            );
          }}
        />
      )}
    </>
  );
}
