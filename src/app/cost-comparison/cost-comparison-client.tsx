"use client";
import { PageHeading } from "@/components/page-heading";

import { TranslatedText, LocalizedInput } from "@/components/translated-text";
import { useState } from "react";
import { PROCEDURES_DATA } from "@/lib/cost-benchmarks";
import { CostBars } from "@/components/cost-bars";
import { QuoteButton } from "@/components/provider-detail";
import { PriceDisplay } from "@/components/price-display";
import type { CostEstimate, Hospital } from "@/types/database";
import { PackageRows } from "@/components/provider-detail";
import { useRealtimeSync } from "@/hooks/use-realtime-sync";
export function CostComparisonClient({
  initialProcedureKey = "cabg",
  costs = [],
}: {
  initialProcedureKey?: string;
  initialDestinationKey?: string;
  hospitals?: Partial<Hospital>[];
  costs?: CostEstimate[];
}) {
  const [procedure, setProcedure] = useState(
    PROCEDURES_DATA[initialProcedureKey] ? initialProcedureKey : "cabg",
  );
  const [travel, setTravel] = useState(950);
  const p = PROCEDURES_DATA[procedure];
  const words =
    p.name
      .toLowerCase()
      .match(/cabg|knee|hip|liver|kidney|ivf|spine|oncology/) || [];
  const matching = costs.filter((c) =>
    words.some((w) => c.treatment_name.toLowerCase().includes(w)),
  );
  const india = matching.length
    ? Math.min(...matching.map((c) => c.min_cost_usd))
    : (p.indiaMin + p.indiaMax) / 2;
  useRealtimeSync(["hospitals", "cost_estimates"]);
  return (
    <div className="space-y-12">
      <header className="public-page-heading">
        <p className="editorial-eyebrow">
          <TranslatedText text={"Plan with clarity"} />
        </p>
        <PageHeading className="editorial-title">
          <TranslatedText text={"The full cost of care."} />
        </PageHeading>
        <p className="mt-5 text-slate-500">
          <TranslatedText
            text={
              "Compare treatment benchmarks and plan your travel allowance."
            }
          />
        </p>
      </header>
      <div className="grid gap-12 lg:grid-cols-[1fr_1.3fr]">
        <div className="space-y-6">
          <label className="block text-sm">
            <TranslatedText text={"Procedure"} />
            <select
              value={procedure}
              onChange={(e) => setProcedure(e.target.value)}
              className="editorial-field mt-2"
            >
              {Object.entries(PROCEDURES_DATA).map(([key, p]) => (
                <option key={key} value={key}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <TranslatedText text={"Travel & stay allowance (USD)"} />
            <LocalizedInput
              type="number"
              min="0"
              max="100000"
              value={travel}
              onChange={(e) => setTravel(Math.max(0, Number(e.target.value)))}
              className="editorial-field mt-2"
            />
          </label>
          <div className="border-y border-slate-200/80 py-6">
            <p className="text-sm text-slate-500">
              <TranslatedText
                text={"India treatment + your travel allowance"}
              />
            </p>
            <div className="mt-3 text-2xl">
              <PriceDisplay amountUsd={india + travel} />
            </div>
          </div>
          <QuoteButton procedure={p.name}>
            <TranslatedText text={"Get custom hospital quotes →"} />
          </QuoteButton>
        </div>
        <CostBars
          procedureKey={procedure}
          indiaUsd={matching.length ? india : undefined}
        />
      </div>
      {matching.length > 0 && (
        <section>
          <h2 className="border-b border-slate-200/80 pb-5 text-2xl font-medium">
            <TranslatedText text={"Hospital package details"} />
          </h2>
          <PackageRows costs={matching} />
        </section>
      )}
    </div>
  );
}
