"use client";
import { TranslatedText, LocalizedInput } from "@/components/translated-text";
import { useMemo, useState } from "react";
import { Doctor } from "@/types/database";
import { SpecialistCard } from "@/components/public-cards";
import { useRealtimeSync } from "@/hooks/use-realtime-sync";
export function DoctorsDirectoryClient({
  initialDoctors,
  initialSpecialty = "",
  initialCity = "",
  initialSearch = "",
}: {
  initialDoctors: Doctor[];
  initialSpecialty?: string;
  initialCity?: string;
  initialSearch?: string;
}) {
  const [search, setSearch] = useState(initialSearch);
  const [city, setCity] = useState(initialCity);
  const [specialty, setSpecialty] = useState(initialSpecialty);
  const [language, setLanguage] = useState("");
  useRealtimeSync(["doctors", "hospitals"]);
  const filtered = useMemo(
    () =>
      initialDoctors.filter(
        (d) =>
          (!city || d.city.toLowerCase().includes(city.toLowerCase())) &&
          (!specialty ||
            d.specialty.toLowerCase().includes(specialty.toLowerCase())) &&
          (!language || d.languages_spoken?.includes(language)) &&
          (!search ||
            [
              d.full_name,
              d.hospital_affiliation_name,
              d.specialty,
              ...(d.areas_of_expertise || []),
            ]
              .join(" ")
              .toLowerCase()
              .includes(search.toLowerCase())),
      ),
    [initialDoctors, search, city, specialty, language],
  );
  return (
    <div className="space-y-7">
      <aside className="grid items-end gap-4 border-y border-slate-200/80 py-5 sm:grid-cols-2 lg:grid-cols-5">
        <label className="block text-sm font-medium text-[#0B1F3A]">
          <TranslatedText text={"Search"} />
          <LocalizedInput
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Name or hospital"
            className="mt-2 w-full rounded-lg border border-slate-200/80 px-3 py-3 text-base"
          />
        </label>
        {[
          {
            label: "Specialty",
            value: specialty,
            set: setSpecialty,
            options: [
              ...new Set(initialDoctors.map((d) => d.specialty)),
            ].sort(),
          },
          {
            label: "City",
            value: city,
            set: setCity,
            options: [...new Set(initialDoctors.map((d) => d.city))].sort(),
          },
          {
            label: "Language",
            value: language,
            set: setLanguage,
            options: [
              ...new Set(
                initialDoctors.flatMap((d) => d.languages_spoken || []),
              ),
            ].sort(),
          },
        ].map((f) => (
          <label
            key={f.label}
            className="block text-sm font-medium text-[#0B1F3A]"
          >
            <TranslatedText text={f.label || ""} />
            <select
              value={f.value}
              onChange={(e) => f.set(e.target.value)}
              className="mt-2 w-full rounded-lg border border-slate-200/80 bg-white px-3 py-3 text-base"
            >
              <option value="">
                <TranslatedText text={"All"} />
              </option>
              {f.options.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </label>
        ))}
        {(search || city || specialty || language) && (
          <button
            onClick={() => {
              setSearch("");
              setCity("");
              setSpecialty("");
              setLanguage("");
            }}
            className="text-sm text-[#0B5C4C]"
          >
            <TranslatedText text={"Clear filters"} />
          </button>
        )}
      </aside>
      <div className="min-w-0">
        <p className="text-sm text-slate-500" aria-live="polite">
          {filtered.length} <TranslatedText text={"specialists"} />
        </p>
        <div className="specialist-directory-grid">
          {filtered.map((d) => (
            <SpecialistCard key={d.id} doctor={d} />
          ))}
        </div>
        {!filtered.length && (
          <p className="py-16 text-base text-slate-500">
            <TranslatedText
              text={"No matching specialists. Adjust your filters."}
            />
          </p>
        )}
      </div>
    </div>
  );
}
