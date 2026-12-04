"use client";
import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Search, MapPin, ChevronDown, LoaderCircle } from "lucide-react";
import { matchingSuggestions, type SearchSuggestion } from "@/lib/hero-search";
export function HeroTriageBar({
  suggestions = [],
}: {
  suggestions?: SearchSuggestion[];
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [city, setCity] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [pending, startTransition] = useTransition();
  const id = useId();
  const matches = matchingSuggestions(suggestions, search);
  function choose(label: string) {
    setSearch(label);
    setOpen(false);
    setActive(-1);
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setOpen(false);
        const params = new URLSearchParams();
        if (search.trim()) params.set("search", search.trim());
        if (city) params.set("city", city);
        startTransition(() =>
          router.push("/hospitals" + (params.size ? "?" + params : "")),
        );
      }}
      className="hero-search"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <div className="hero-search-query">
        <Search size={19} strokeWidth={1.5} aria-hidden="true" />
        <input
          value={search}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setSearch(e.target.value);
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
                    : (i + (e.key === "ArrowDown" ? 1 : matches.length - 1)) %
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
        {open && (
          <div className="hero-search-suggestions">
            <p>
              {search.trim()
                ? "Matching treatments & specialties"
                : "Popular searches"}
            </p>
            <ul id={id} role="listbox" aria-label="Search suggestions">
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
                    <small>{option.kind}</small>
                  </button>
                </li>
              ))}
            </ul>
            {!matches.length && (
              <div className="hero-search-no-results">
                No suggestions found. You can still search for “{search}”.
              </div>
            )}
          </div>
        )}
      </div>
      <label className="hero-search-city">
        <span className="sr-only">City</span>
        <MapPin size={17} strokeWidth={1.5} aria-hidden="true" />
        <select value={city} onChange={(e) => setCity(e.target.value)}>
          <option value="">All cities</option>
          {[
            "Delhi",
            "Gurgaon",
            "Mumbai",
            "Chennai",
            "Bangalore",
            "Hyderabad",
          ].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <ChevronDown size={14} aria-hidden="true" />
      </label>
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
          "Search"
        )}
      </button>
    </form>
  );
}
