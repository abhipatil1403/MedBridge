"use client";
import { useState } from "react";
import Link from "@/components/workspace-link";
import type { CostEstimate } from "@/types/database";
import { PackageRows, QuoteButton } from "@/components/provider-detail";
import { CostBars, benchmarkKey } from "@/components/cost-bars";
import { useRealtimeSync } from "@/hooks/use-realtime-sync";
import { slugifyTreatment } from "@/lib/treatment-benchmarks";
export function TreatmentsClient({
  initialCosts,
  procedureName,
}: {
  initialCosts: CostEstimate[];
  procedureName?: string;
}) {
  const [search, setSearch] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [procedure, setProcedure] = useState("");
  useRealtimeSync(["cost_estimates", "hospitals"]);
  const specialties = [...new Set(initialCosts.map((c) => c.specialty_name))]
    .filter(Boolean)
    .sort();
  const filtered = initialCosts.filter(
    (c) =>
      (!specialty || c.specialty_name === specialty) &&
      (!search ||
        [c.treatment_name, c.specialty_name, c.hospital?.name]
          .join(" ")
          .toLowerCase()
          .includes(search.toLowerCase())),
  );
  const names = [...new Set(filtered.map((c) => c.treatment_name))].sort();
  const selected = names.includes(procedure) ? procedure : names[0];
  const costs = filtered.filter((c) => c.treatment_name === selected);
  const key = benchmarkKey(selected || "");
  if (!initialCosts.length) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <h2 className="text-2xl font-medium tracking-tight text-[#0B1F3A]">
          Get a personalised hospital estimate.
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-500">
          Published hospital packages are not available
          {procedureName ? ` for ${procedureName}` : " yet"}. Share your
          requirements so the care team can request an itemised quote from a
          suitable hospital.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-5">
          <QuoteButton procedure={procedureName}>
            Request hospital quotes →
          </QuoteButton>
          <Link
            href="/hospitals"
            className="text-sm font-medium text-[#0B5C4C]"
          >
            Explore hospitals →
          </Link>
        </div>
      </section>
    );
  }
  return (
    <div className="space-y-10">
      <div className="grid gap-4 border-y border-slate-200/80 py-5 sm:grid-cols-3">
        <label className="text-sm">
          Find a procedure
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="editorial-field mt-2"
            placeholder="Treatment or hospital"
          />
        </label>
        <label className="text-sm">
          Specialty
          <select
            value={specialty}
            onChange={(e) => setSpecialty(e.target.value)}
            className="editorial-field mt-2"
          >
            <option value="">All specialties</option>
            {specialties.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          Procedure
          <select
            value={selected || ""}
            onChange={(e) => setProcedure(e.target.value)}
            className="editorial-field mt-2"
          >
            {names.map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
      </div>
      {selected ? (
        <>
          <div className="grid gap-10 lg:grid-cols-2">
            <div>
              <p className="editorial-eyebrow">Compare the cost</p>
              <h2 className="text-3xl font-medium tracking-tight">
                {selected}
              </h2>
              <p className="mt-4 mb-6 text-slate-500">
                Explore hospital packages and the details behind each estimate.
              </p>
              <QuoteButton procedure={selected}>
                Get custom hospital quotes →
              </QuoteButton>
              <Link
                href={"/treatments/" + slugifyTreatment(selected)}
                className="mt-4 block text-sm text-[#0B5C4C]"
              >
                View procedure →
              </Link>
            </div>
            {selected && (
              <CostBars
                procedureKey={key}
                indiaUsd={Math.min(...costs.map((c) => c.min_cost_usd))}
              />
            )}
          </div>
          <section className="border-t border-slate-200/80">
            <PackageRows costs={costs} />
          </section>
        </>
      ) : (
        <p className="py-12 text-slate-500">
          No matching packages. Try another specialty.
        </p>
      )}
    </div>
  );
}
