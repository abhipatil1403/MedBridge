"use client";
import {UiCopy} from "@/components/ui-copy";
import {matchesTreatment} from "@/lib/care-matching";
import { TranslatedText, LocalizedInput } from "@/components/translated-text";
import { useState } from "react";
import { useLanguage } from "@/context/language-context";
import Link from "@/components/workspace-link";
import type { CostEstimate } from "@/types/database";
import { PackageRows, QuoteButton } from "@/components/provider-detail";
import { CostBars, benchmarkKey } from "@/components/cost-bars";
import { useRealtimeSync } from "@/hooks/use-realtime-sync";
import { slugifyTreatment } from "@/lib/treatment-benchmarks";
export function TreatmentsClient({
  initialCosts,
  procedureName,
  directory,
}: {
  initialCosts: CostEstimate[];
  procedureName?: string;
  directory?: {
    id: string;
    name: string;
    slug: string;
    specialty: string;
    description: string | null;
  }[];
}) {
  const { t } = useLanguage();
  const [topic,setTopic]=useState("");
  const [search, setSearch] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [procedure, setProcedure] = useState("");
  useRealtimeSync(["cost_estimates", "hospitals", "treatment_directory"]);
  const specialties = [...new Set(initialCosts.map((c) => c.specialty_name))]
    .filter(Boolean)
    .sort();
  const filtered = initialCosts.filter(
    (c) =>
      (!specialty || c.specialty_name === specialty) &&
      (!search ||
        matchesTreatment(search,[c.treatment_name, c.specialty_name, c.hospital?.name])),
  );
  const names = [...new Set(filtered.map((c) => c.treatment_name))].sort();
  const selected = names.includes(procedure) ? procedure : names[0];
  const costs = filtered.filter((c) => c.treatment_name === selected);
  const key = benchmarkKey(selected || "");
  if (directory) {
    const specialties = [...new Set(directory.map((p) => p.specialty))].sort();
    const procedures = directory.filter(
      (p) =>
        (!specialty || p.specialty === specialty) &&
        matchesTreatment(search,[p.name, p.specialty, p.description, t(p.name), t(p.specialty)]),
    );
    return (
      <div className="space-y-6">
        <details className="rounded-2xl bg-[#eff7f3] p-5">
          <summary className="cursor-pointer font-medium">{t("Explore by condition")}</summary>
          <p className="my-3"><UiCopy value="Browse catalogue topics. Your care team can confirm which options apply to you."/></p>
          <label>{t("Search")}<input className="editorial-field" value={topic} onChange={e=>setTopic(e.target.value)} /></label>
          <div className="my-4 flex flex-wrap gap-2">
           {[...new Set(["Stroke recovery","Cancer","Heart disease","IVF","Kidney transplant","Neurorehabilitation",...specialties,...directory.map(p=>p.name)])]
             .filter(s=>s&&matchesTreatment(topic,[s,t(s)])).slice(0,24).map(s=>
             <button className="editorial-button-outline" key={s} onClick={()=>{setSpecialty("");setSearch(s);setTopic(s);}}>{t(s)}</button>)}
          </div>
          {!!topic.trim()&&<div className="flex flex-wrap gap-4 text-[#0B5C4C]">
           <Link href={"/hospitals?search="+encodeURIComponent(topic)}>{t("Hospitals")}</Link>
           <Link href={"/doctors?search="+encodeURIComponent(topic)}>{t("Specialists")}</Link>
           <Link href="/neuro-rehab">{t("Neurorehabilitation")}</Link>
           <Link href="/second-opinion">{t("Second opinion")}</Link>
           <button onClick={()=>{setSearch("");setTopic("");setSpecialty("");}}>{t("Clear")}</button>
          </div>}
        </details>
        <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:grid-cols-2">
          <label className="text-sm">
            <TranslatedText text={"Find a procedure"} />
            <LocalizedInput
              className="editorial-field mt-2"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Treatment or specialty"
            />
          </label>
          <label className="text-sm">
            <TranslatedText text={"Specialty"} />
            <select
              className="editorial-field mt-2"
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
            >
              <option value="">
                <TranslatedText text={"All specialties"} />
              </option>
              {specialties.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
        </div>
        <p className="text-sm text-slate-500">
          {procedures.length}{" "}
          <TranslatedText
            text={
              "procedures · Hospital prices are confirmed after reviewing your reports."
            }
          />
        </p>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {procedures.map((p) => (
            <article
              key={p.id}
              className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6"
            >
              <p className="text-sm text-[#0B5C4C]">
                <TranslatedText text={p.specialty || ""} />{" "}
              </p>
              <h2 className="mt-2 text-xl font-medium text-[#0B1F3A]">
                <TranslatedText text={p.name || ""} />
              </h2>
              <p className="mt-3 mb-5 text-sm leading-7 text-slate-500">
                <TranslatedText text={p.description || ""} />
              </p>
              <div className="mt-auto flex flex-wrap items-center gap-4">
                <QuoteButton procedure={p.name}>
                  <TranslatedText text={"Request quote"} />
                </QuoteButton>
                <Link
                  href={"/treatments/" + p.slug}
                  className="text-sm text-[#0B5C4C]"
                >
                  <TranslatedText text={"View details →"} />
                </Link>
              </div>
            </article>
          ))}
        </div>
        {!procedures.length && (
          <p className="py-8 text-slate-500">
            <TranslatedText
              text={
                "No matching procedures. Try another specialty or ask the care team."
              }
            />
          </p>
        )}
      </div>
    );
  }
  if (!initialCosts.length) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <h2 className="text-2xl font-medium tracking-tight text-[#0B1F3A]">
          <TranslatedText text={"Get a personalised hospital estimate."} />
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-500">
          <TranslatedText
            text={"Published hospital packages are not available"}
          />
          {procedureName ? ` for ${procedureName}` : " yet"}
          <TranslatedText
            text={
              ". Share your requirements so the care team can request an itemised quote from a suitable hospital."
            }
          />
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-5">
          <QuoteButton procedure={procedureName}>
            <TranslatedText text={"Request hospital quotes →"} />
          </QuoteButton>
          <Link
            href="/hospitals"
            className="text-sm font-medium text-[#0B5C4C]"
          >
            <TranslatedText text={"Explore hospitals →"} />
          </Link>
        </div>
      </section>
    );
  }
  return (
    <div className="space-y-10">
      <div className="grid gap-4 border-y border-slate-200/80 py-5 sm:grid-cols-3">
        <label className="text-sm">
          <TranslatedText text={"Find a procedure"} />
          <LocalizedInput
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="editorial-field mt-2"
            placeholder="Treatment or hospital"
          />
        </label>
        <label className="text-sm">
          <TranslatedText text={"Specialty"} />
          <select
            value={specialty}
            onChange={(e) => setSpecialty(e.target.value)}
            className="editorial-field mt-2"
          >
            <option value="">
              <TranslatedText text={"All specialties"} />
            </option>
            {specialties.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <TranslatedText text={"Procedure"} />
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
              <p className="editorial-eyebrow">
                <TranslatedText text={"Compare the cost"} />
              </p>
              <h2 className="text-3xl font-medium tracking-tight">
                {selected}
              </h2>
              <p className="mt-4 mb-6 text-slate-500">
                <TranslatedText
                  text={
                    "Explore hospital packages and the details behind each estimate."
                  }
                />
              </p>
              <QuoteButton procedure={selected}>
                <TranslatedText text={"Get custom hospital quotes →"} />
              </QuoteButton>
              <Link
                href={"/treatments/" + slugifyTreatment(selected)}
                className="mt-4 block text-sm text-[#0B5C4C]"
              >
                <TranslatedText text={"View procedure →"} />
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
          <TranslatedText
            text={"No matching packages. Try another specialty."}
          />
        </p>
      )}
    </div>
  );
}
