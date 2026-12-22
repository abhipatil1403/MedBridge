"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {FeedbackMessage} from "@/components/feedback";
import {UiCopy} from "@/components/ui-copy";
import { ActionArrow } from "@/components/action-arrow";
import { PageHeading } from "@/components/page-heading";

import { useState, useEffect, useCallback } from "react";
import Link from "@/components/workspace-link";
import { X } from "@/components/ui-icons";
import { useCompareItems, saveCompareItems } from "@/lib/compare-store";
import { SmartMedicalImage } from "@/components/smart-image";
import { PriceDisplay } from "@/components/price-display";
import { useRealtimeSync } from "@/hooks/use-realtime-sync";
import type { Hospital, Doctor, CostEstimate } from "@/types/database";
type RecordItem = Partial<Hospital & Doctor> & {
  id: string;
  type: "hospital" | "doctor";
  name: string;
  cost_estimates?: CostEstimate[];
};
export function CompareClient({
  compact = false,
  onQuote,
}: {
  compact?: boolean;
  onQuote?: () => void;
}) {
  const {t:uiLabel}=useInterfaceLanguage();
  const items = useCompareItems();
  const [records, setRecords] = useState<RecordItem[]>([]);
  const [procedure, setProcedure] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const ids = items.map((i) => i.id).join(",");
  const load = useCallback(
    async (signal?: AbortSignal) => {
      if (!ids) {
        setRecords([]);
        return;
      }
      setLoading(true);
      try {
        const response = await fetch("/api/catalog/compare?ids=" + ids, {
          signal,
        });
        const data = await response.json();
        if (!response.ok)
          throw new Error(data.error || "Comparison unavailable");
        setRecords([
          ...data.hospitals.map((h: Hospital) => ({ ...h, type: "hospital" })),
          ...data.doctors.map((d: Doctor) => ({
            ...d,
            type: "doctor",
            name: d.full_name,
          })),
        ]);
        setError("");
      } catch (e) {
        if (signal?.aborted) return;
        setError(e instanceof Error ? e.message : "Comparison unavailable");
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [ids],
  );
  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);
  useRealtimeSync(["hospitals", "doctors", "cost_estimates"], () => {
    void load();
  });
  const procedures = [
    ...new Set(
      records.flatMap(
        (r) => r.cost_estimates?.map((c) => c.treatment_name) || [],
      ),
    ),
  ].sort();
  const selected = procedures.includes(procedure)
    ? procedure
    : procedures[0] || "";
  const estimates = records
    .filter((r) => r.type === "hospital")
    .map((r) => r.cost_estimates?.find((c) => c.treatment_name === selected))
    .filter((c): c is CostEstimate => !!c && c.min_cost_usd > 0);
  const lowest =
    estimates.length > 1
      ? Math.min(...estimates.map((c) => c.min_cost_usd))
      : null;
  const quote = (r: RecordItem) => {
    onQuote?.();
    window.dispatchEvent(
      new CustomEvent("open_quote_modal", {
        detail: {
          hospitalId: r.type === "hospital" ? r.id : undefined,
          hospitalName: r.type === "hospital" ? r.name : undefined,
          doctorId: r.type === "doctor" ? r.id : undefined,
          doctorName: r.type === "doctor" ? r.name : undefined,
          procedure: r.type === "hospital" ? selected : undefined,
          specialty: r.specialty,
        },
      }),
    );
  };
  const rows = [
    "Accreditation",
    "City",
    "Fixed package cost",
    "Inpatient stay",
    "ICU / implant inclusions",
    "Specialist experience",
    "Video consult fee",
    "Next video slot",
  ];
  return (
    <div className="space-y-7">
      {!compact && (
        <header>
          <p className="editorial-eyebrow"><UiCopy value="Your shortlist"/></p>
          <PageHeading className="editorial-title">Make the choice clearer.</PageHeading>
          <p className="mt-3 text-slate-500">
            <UiCopy value="Compare up to four hospitals or specialists."/>
          </p>
        </header>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-700">
          <FeedbackMessage role="alert">{error}</FeedbackMessage>{" "}
          <button onClick={() => void load()} className="underline">
            Retry
          </button>
        </p>
      )}
      {!items.length ? (
        <div className="border-y border-slate-200/80 py-14 text-center">
          <p className="mb-5 text-slate-500">
            <UiCopy value="Add providers to your shortlist."/>
          </p>
          <Link href="/hospitals" className="mr-6 text-[#0B5C4C] underline">
            <UiCopy value="Browse hospitals"/>
          </Link>
          <Link href="/doctors" className="text-[#0B5C4C] underline">
            <UiCopy value="Browse specialists"/>
          </Link>
        </div>
      ) : (
        <>
          {procedures.length > 0 && (
            <label className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
              <UiCopy value="Compare the same procedure"/>
              <select
                value={selected}
                onChange={(e) => setProcedure(e.target.value)}
                className="editorial-field max-w-md"
              >
                {procedures.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
          )}
          <div className="max-h-[65vh] overflow-auto rounded-xl border border-slate-200/80">
            <table
              aria-busy={loading}
              className="w-full border-collapse text-left text-sm"
            >
              <thead className="sticky top-0 z-10 bg-white">
                <tr className="border-b border-slate-200/80">
                  <th className="sticky left-0 z-20 min-w-40 bg-white p-5 font-medium text-slate-500">
                    <UiCopy value="Clinical details"/>
                  </th>
                  {items.map((item) => {
                    const r = records.find((r) => r.id === item.id);
                    return (
                      <th
                        key={item.id}
                        className="min-w-56 p-5 align-top font-normal"
                      >
                        <div className="mb-3 flex justify-between">
                          <span className="text-xs uppercase tracking-wider text-slate-500">
                            {item.type === "doctor" ? uiLabel("Specialist") : uiLabel("Hospital")}
                          </span>
                          <button
                            onClick={() =>
                              saveCompareItems(
                                items.filter((i) => i.id !== item.id),
                              )
                            }
                            aria-label={"Remove " + item.name}
                          >
                            <X size={16} strokeWidth={1.35} />
                          </button>
                        </div>
                        <SmartMedicalImage
                          src={r?.image_url}
                          alt={item.name}
                          entityType={item.type}
                          aspectRatio="16/10"
                          wrapperClassName={
                            item.type === "doctor"
                              ? "mb-3 h-16 w-16 rounded-full"
                              : "mb-3 h-24 rounded-lg"
                          }
                        />
                        <Link
                          href={
                            "/" +
                            (item.type === "hospital"
                              ? "hospitals"
                              : "doctors") +
                            "/" +
                            (r?.slug || "")
                          }
                          className="font-medium text-[#0B1F3A]"
                        >
                          {item.name}
                        </Link>
                        {!r && !loading && (
                          <p className="mt-2 text-slate-500">
                            <UiCopy value="Currently unavailable"/>
                          </p>
                        )}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70">
                {rows.map((label, index) => (
                  <tr key={label}>
                    <th
                      scope="row"
                      className="sticky left-0 bg-white p-5 font-normal text-slate-500"
                    >
                      {label}
                    </th>
                    {items.map((item) => {
                      const r = records.find((r) => r.id === item.id);
                      const c = r?.cost_estimates?.find(
                        (c) => c.treatment_name === selected,
                      );
                      const value = !r ? (
                        "—"
                      ) : index === 0 ? (
                        r.accreditations?.join(" · ") || "Not listed"
                      ) : index === 1 ? (
                        r.city || "Not listed"
                      ) : index === 2 ? (
                        c ? (
                          <>
                            <PriceDisplay
                              amountUsd={c.min_cost_usd}
                              size="sm"
                            />
                            <span className="mt-1 block text-xs text-slate-500">
                              {c.is_estimate
                                ? uiLabel("Catalog estimate · quote to confirm")
                                : uiLabel("Published package · quote to confirm")}
                            </span>
                          </>
                        ) : (
                          "Request itemized quote"
                        )
                      ) : index === 3 ? (
                        c?.hospital_stay_days != null ? (
                          c.hospital_stay_days + " days"
                        ) : (
                          "Confirm with provider"
                        )
                      ) : index === 4 ? (
                        c?.inclusions?.length ? (
                          c.inclusions.join(" · ")
                        ) : (
                          "Confirm in itemized quote"
                        )
                      ) : index === 5 ? (
                        r.years_of_experience != null ? (
                          r.years_of_experience + " years"
                        ) : (
                          "—"
                        )
                      ) : index === 6 ? (
                        r.teleconsult_fee_usd != null ? (
                          <PriceDisplay
                            amountUsd={r.teleconsult_fee_usd}
                            size="sm"
                          />
                        ) : (
                          "On request"
                        )
                      ) : (
                        <button
                          className="text-[#0B5C4C] underline"
                          onClick={() => r && quote(r)}
                        >
                          <UiCopy value="Request availability"/>
                        </button>
                      );
                      return (
                        <td
                          key={item.id}
                          className={
                            "p-5 align-top text-[#0B1F3A] " +
                            (index === 2 &&
                            lowest !== null &&
                            c?.min_cost_usd === lowest
                              ? "bg-emerald-50/70"
                              : "")
                          }
                        >
                          {value}
                        </td>
                      );
                    })}
                  </tr>
                ))}
                <tr>
                  <th className="sticky left-0 bg-white p-5 font-normal text-slate-500">
                    <UiCopy value="Next step"/>
                  </th>
                  {items.map((item) => (
                    <td key={item.id} className="p-5">
                      <button
                        disabled={!records.some((r) => r.id === item.id)}
                        onClick={() =>
                          quote(records.find((r) => r.id === item.id)!)
                        }
                        className="editorial-button disabled:opacity-40"
                      >
                        <UiCopy value="Request Quote"/> <ActionArrow />
                      </button>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-xs leading-relaxed text-slate-500">
            <UiCopy value="Only the same procedure is compared for price. Published estimates are confirmed in a hospital quote. Availability is confirmed by the provider."/>
          </p>
        </>
      )}
    </div>
  );
}
