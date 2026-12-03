"use client";
import { useMemo, useState } from "react";
import { HospitalCard, ListedHospital } from "@/components/public-cards";
import { useRealtimeSync } from "@/hooks/use-realtime-sync";
export function HospitalsDirectoryClient({
  initialHospitals,
  initialCity = "",
  initialSearch = "",
}: {
  initialHospitals: ListedHospital[];
  initialCity?: string;
  initialSearch?: string;
}) {
  const [search, setSearch] = useState(initialSearch);
  const [city, setCity] = useState(initialCity);
  const [accreditation, setAccreditation] = useState("");
  useRealtimeSync(["hospitals", "doctors", "cost_estimates"]);
  const cities = [...new Set(initialHospitals.map((h) => h.city))].sort();
  const filtered = useMemo(
    () =>
      initialHospitals.filter((h) => {
        const text = [
          h.name,
          h.city,
          h.summary,
          ...(h.cost_estimates || []).flatMap((c) => [
            c.treatment_name,
            c.specialty_name,
          ]),
        ]
          .join(" ")
          .toLowerCase();
        return (
          (!city || h.city.toLowerCase().includes(city.toLowerCase())) &&
          (!accreditation || h.accreditations?.includes(accreditation)) &&
          (!search || text.includes(search.toLowerCase()))
        );
      }),
    [initialHospitals, search, city, accreditation],
  );
  return (
    <div>
      <form
        onSubmit={(e) => e.preventDefault()}
        className="mb-8 flex flex-wrap items-center gap-3 border-y border-slate-200 py-5"
      >
        <input
          aria-label="Hospital or specialty"
          placeholder="Hospital, procedure or specialty"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="min-w-48 flex-1 rounded-full border border-slate-300 px-5 py-3 text-base"
        />
        <select
          aria-label="City"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          className="rounded-full border border-slate-300 bg-white px-5 py-3 text-base"
        >
          <option value="">All cities</option>
          {cities.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select
          aria-label="Accreditation"
          value={accreditation}
          onChange={(e) => setAccreditation(e.target.value)}
          className="rounded-full border border-slate-300 bg-white px-5 py-3 text-base"
        >
          <option value="">Accreditation</option>
          <option>JCI</option>
          <option>NABH</option>
        </select>
        {(search || city || accreditation) && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setCity("");
              setAccreditation("");
            }}
            className="px-3 text-sm text-slate-500"
          >
            Reset
          </button>
        )}
      </form>
      <p className="mb-5 text-sm text-slate-500" aria-live="polite">
        {filtered.length} hospitals
      </p>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((h) => (
          <HospitalCard key={h.id} hospital={h} />
        ))}
      </div>
      {!filtered.length && (
        <p className="py-16 text-center text-base text-slate-500">
          No matching hospitals. Try another city or specialty.
        </p>
      )}
    </div>
  );
}
