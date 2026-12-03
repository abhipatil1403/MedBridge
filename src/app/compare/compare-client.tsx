"use client";
import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { CompareItem } from "@/components/compare-tray";
import { SmartMedicalImage } from "@/components/smart-image";
import { PriceDisplay } from "@/components/price-display";
import { useRealtimeSync } from "@/hooks/use-realtime-sync";
export function CompareClient() {
  const [items, setItems] = useState<CompareItem[]>([]);
  const [records, setRecords] = useState<any[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const sync = () => {
      try {
        setItems(
          JSON.parse(localStorage.getItem("medbridge_compare_items") || "[]"),
        );
      } catch {
        setItems([]);
      }
    };
    sync();
    window.addEventListener("medbridge_compare_updated", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("medbridge_compare_updated", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        "/api/catalog/compare?ids=" + items.map((i) => i.id).join(","),
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setRecords([
        ...data.hospitals.map((h: any) => ({ ...h, type: "hospital" })),
        ...data.doctors.map((d: any) => ({
          ...d,
          type: "doctor",
          name: d.full_name,
        })),
      ]);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Comparison unavailable");
    } finally {
      setLoading(false);
    }
  }, [items]);
  useEffect(() => {
    void load();
  }, [load]);
  useRealtimeSync(["hospitals", "doctors", "cost_estimates"], () => {
    void load();
  });
  const remove = (id: string) => {
    const next = items.filter((i) => i.id !== id);
    localStorage.setItem("medbridge_compare_items", JSON.stringify(next));
    window.dispatchEvent(new Event("medbridge_compare_updated"));
  };
  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-4xl font-semibold tracking-tight text-[#0B1F3A]">
          Make the choice clearer.
        </h1>
        <p className="mt-4 text-base text-slate-500">
          Compare up to four hospitals or specialists.
        </p>
      </header>
      {error && (
        <p role="alert" className="text-red-700">
          {error}{" "}
          <button onClick={() => void load()} className="underline">
            Retry
          </button>
        </p>
      )}
      {!items.length ? (
        <div className="border-y border-slate-200 py-16 text-center">
          <p className="mb-6 text-slate-500">Select providers to compare.</p>
          <Link href="/hospitals" className="mr-6 text-[#0B5C4C] underline">
            Browse hospitals
          </Link>
          <Link href="/doctors" className="text-[#0B5C4C] underline">
            Browse specialists
          </Link>
        </div>
      ) : loading ? (
        <p role="status">Loading comparison…</p>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
          {items.map((item) => {
            const r = records.find((r) => r.id === item.id);
            if (!r)
              return (
                <div key={item.id} className="border-t border-slate-200 py-6">
                  <p>{item.name} is unavailable.</p>
                  <button
                    onClick={() => remove(item.id)}
                    className="mt-3 text-sm underline"
                  >
                    Remove
                  </button>
                </div>
              );
            const estimate = r.cost_estimates
              ?.filter((c: any) => c.min_cost_usd > 0)
              .sort((a: any, b: any) => a.min_cost_usd - b.min_cost_usd)[0];
            return (
              <article
                key={r.id}
                className="min-w-0 border-t border-slate-200 pt-4"
              >
                <div className="mb-4 flex justify-between text-sm text-slate-500">
                  <span>
                    {r.type === "hospital" ? "Hospital" : "Specialist"}
                  </span>
                  <button
                    aria-label={"Remove " + r.name}
                    onClick={() => remove(r.id)}
                  >
                    Remove
                  </button>
                </div>
                <SmartMedicalImage
                  src={r.image_url}
                  alt={r.name}
                  entityType={r.type}
                  aspectRatio="16/10"
                  wrapperClassName="rounded-xl"
                />
                <h2 className="mt-5 text-lg font-semibold text-[#0B1F3A]">
                  {r.name}
                </h2>
                <p className="mt-2 text-sm text-slate-500">{r.city}</p>
                <dl className="mt-6 divide-y divide-slate-100 text-sm">
                  {(r.type === "hospital"
                    ? [
                        [
                          "Accreditation",
                          r.accreditations?.join(" · ") || "Not listed",
                        ],
                        ["Beds", r.bed_count ?? "Not listed"],
                        ["Procedure", estimate?.treatment_name || "On request"],
                      ]
                    : [
                        ["Credentials", r.qualifications || "Not listed"],
                        [
                          "Experience",
                          r.years_of_experience != null
                            ? r.years_of_experience + " yrs"
                            : "Not listed",
                        ],
                        [
                          "Affiliation",
                          r.hospital_affiliation_name || "Not listed",
                        ],
                      ]
                  ).map(([k, v]) => (
                    <div key={k} className="py-4">
                      <dt className="text-slate-500">{k}</dt>
                      <dd className="mt-1 text-[#0B1F3A]">{v}</dd>
                    </div>
                  ))}
                  <div className="py-4">
                    <dt className="text-slate-500">
                      {r.type === "hospital" ? "Package from" : "Video consult"}
                    </dt>
                    <dd className="mt-2">
                      {(r.type === "hospital"
                        ? estimate?.min_cost_usd
                        : r.teleconsult_fee_usd) != null ? (
                        <PriceDisplay
                          amountUsd={
                            r.type === "hospital"
                              ? estimate.min_cost_usd
                              : r.teleconsult_fee_usd
                          }
                          size="sm"
                        />
                      ) : (
                        "Request pricing"
                      )}
                    </dd>
                  </div>
                </dl>
                <div className="mt-4 flex flex-wrap gap-4 text-sm font-medium text-[#0B5C4C]">
                  <Link href={"/" + r.type + "/" + r.slug}>View profile</Link>
                  <button
                    onClick={() =>
                      window.dispatchEvent(
                        new CustomEvent("open_quote_modal", {
                          detail: {
                            hospitalId:
                              r.type === "hospital" ? r.id : undefined,
                            doctorId: r.type === "doctor" ? r.id : undefined,
                            hospitalName:
                              r.type === "hospital" ? r.name : undefined,
                            doctorName:
                              r.type === "doctor" ? r.name : undefined,
                            specialty: r.specialty,
                          },
                        }),
                      )
                    }
                  >
                    Request quote
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
