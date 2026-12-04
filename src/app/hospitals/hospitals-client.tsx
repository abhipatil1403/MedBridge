"use client";
import { TranslatedText, LocalizedInput } from "@/components/translated-text";
import { useMemo, useState } from "react";
import { HospitalCard, ListedHospital } from "@/components/public-cards";
import { useRealtimeSync } from "@/hooks/use-realtime-sync";
import { PriceDisplay } from "@/components/price-display";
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
  const [specialty, setSpecialty] = useState("");
  const [budget, setBudget] = useState("");
  useRealtimeSync(["hospitals", "doctors", "cost_estimates"]);
  const cities = [...new Set(initialHospitals.map((h) => h.city))]
    .filter(Boolean)
    .sort();
  const specialties = [
    ...new Set(
      initialHospitals.flatMap(
        (h) => h.cost_estimates?.map((c) => c.specialty_name) || [],
      ),
    ),
  ]
    .filter(Boolean)
    .sort();
  const filtered = useMemo(
    () =>
      initialHospitals.filter((h) => {
        const costs = h.cost_estimates || [];
        const text = [
          h.name,
          h.city,
          h.summary,
          ...costs.flatMap((c) => [c.treatment_name, c.specialty_name]),
        ]
          .join(" ")
          .toLowerCase();
        return (
          (!city || h.city.toLowerCase().includes(city.toLowerCase())) &&
          (!accreditation || h.accreditations?.includes(accreditation)) &&
          (!search || text.includes(search.toLowerCase())) &&
          (!specialty || costs.some((c) => c.specialty_name === specialty)) &&
          (!budget ||
            costs.some(
              (c) =>
                c.min_cost_usd > 0 &&
                c.min_cost_usd <= Number(budget) &&
                (!specialty || c.specialty_name === specialty),
            ))
        );
      }),
    [initialHospitals, search, city, accreditation, specialty, budget],
  );
  return (
    <div className="grid items-start gap-10 lg:grid-cols-[220px_minmax(0,1fr)]">
      <form
        onSubmit={(e) => e.preventDefault()}
        className="divide-y divide-slate-200/80 border-t border-slate-200/80 lg:sticky lg:top-24"
      >
        <label className="block py-5 text-sm">
          <TranslatedText text={"Find a hospital"} />
          <LocalizedInput
            className="editorial-field mt-3"
            placeholder="Name or procedure"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        {[
          { label: "City", value: city, set: setCity, options: cities },
          {
            label: "Accreditation",
            value: accreditation,
            set: setAccreditation,
            options: ["JCI", "NABH"],
          },
          {
            label: "Specialty",
            value: specialty,
            set: setSpecialty,
            options: specialties,
          },
        ].map((f) => (
          <label key={f.label} className="block py-5 text-sm">
            <TranslatedText text={f.label || ""} />
            <select
              className="editorial-field mt-3"
              value={f.value}
              onChange={(e) => f.set(e.target.value)}
            >
              <option value="">
                <TranslatedText
                  text={
                    f.label === "City"
                      ? "All cities"
                      : f.label === "Accreditation"
                        ? "All accreditations"
                        : "All specialties"
                  }
                />
              </option>
              {f.options.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        ))}
        <label className="block py-5 text-sm">
          <TranslatedText text={"Max package budget"} />
          <select
            className="editorial-field mt-3"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
          >
            <option value="">
              <TranslatedText text={"Any budget"} />
            </option>
            {[5000, 10000, 20000, 50000].map((n) => (
              <option key={n} value={n}>
                USD {n.toLocaleString()}
              </option>
            ))}
          </select>
          {budget && (
            <span className="mt-2 block text-xs text-slate-500">
              <TranslatedText text={"Equivalent to"} />{" "}
              <PriceDisplay amountUsd={Number(budget)} size="sm" />
            </span>
          )}
        </label>
        <button
          type="button"
          className="py-5 text-sm text-slate-500 underline"
          onClick={() => {
            setSearch("");
            setCity("");
            setAccreditation("");
            setSpecialty("");
            setBudget("");
          }}
        >
          <TranslatedText text={"Reset filters"} />
        </button>
      </form>
      <section>
        <p className="mb-5 text-sm text-slate-500" aria-live="polite">
          {filtered.length} <TranslatedText text={"hospitals"} />
        </p>
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((h) => (
            <HospitalCard key={h.id} hospital={h} />
          ))}
        </div>
        {!filtered.length && (
          <p className="border-t border-slate-200 py-16 text-slate-500">
            <TranslatedText
              text={"No matching hospitals. Adjust your filters."}
            />
          </p>
        )}
      </section>
    </div>
  );
}
