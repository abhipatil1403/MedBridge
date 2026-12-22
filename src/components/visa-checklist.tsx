"use client";
import {UiCopy} from "@/components/ui-copy";
import { TranslatedText, LocalizedInput } from "@/components/translated-text";
import { useEffect, useState } from "react";
import { QuoteButton } from "./provider-detail";
import { CountrySelect } from "./country-fields";
import { countryFor } from "@/lib/geography";
const countries = [
  "United Arab Emirates",
  "Saudi Arabia",
  "United Kingdom",
  "United States",
  "Kenya",
  "Nigeria",
  "Bangladesh",
  "Oman",
  "Singapore",
  "Other country",
];
export function VisaChecklist() {
  const [country, setCountry] = useState(countries[0]);
  const [category, setCategory] = useState("e-M1 V");
  const [companion, setCompanion] = useState(false);
  const [checked, setChecked] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const v = JSON.parse(
        localStorage.getItem("medbridge_visa_checklist") || "null",
      );
      if (v) {
        if (typeof v.country === "string") setCountry(v.country);
        if (["e-M1 V", "e-M3 V"].includes(v.category)) setCategory(v.category);
        setCompanion(!!v.companion);
        if (Array.isArray(v.checked))
          setChecked(v.checked.filter((x: unknown) => typeof x === "string"));
      }
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready)
      localStorage.setItem(
        "medbridge_visa_checklist",
        JSON.stringify({ country, category, companion, checked }),
      );
  }, [country, category, companion, checked, ready]);
  const docs = [
    {
      id: "passport",
      title: "Passport bio page",
      detail:
        "Check validity and passport requirements on the official portal.",
    },
    {
      id: "photo",
      title: "Recent photograph",
      detail: "Prepare a clear image matching the portal specification.",
    },
    {
      id: "letter",
      title: "Indian hospital letter",
      detail:
        "Include the patient’s identity and proposed admission or treatment date.",
    },
    {
      id: "eligibility",
      title: country + " eligibility & visa category",
      detail:
        "Confirm nationality eligibility, category, fees and entry rules on the official portal.",
    },
    ...(companion
      ? [
          {
            id: "attendant",
            title: "Attendant’s separate application",
            detail:
              "Prepare the attendant’s passport and link the patient’s medical visa details.",
          },
        ]
      : []),
  ];
  return (
    <div className="grid gap-12 lg:grid-cols-[300px_1fr]">
      <aside className="space-y-6">
        <label className="block text-sm">
          <TranslatedText text={"Passport country"} />
          <div className="mt-2">
            <CountrySelect
              value={country}
              onChange={(code) => {
                setCountry(countryFor(code)?.name || code);
                setChecked((v) => v.filter((x) => x !== "eligibility"));
              }}
            />
          </div>
          <p className="mt-2 text-xs leading-6 text-slate-500">
            <UiCopy value="Choose the country that issued your passport. Your current location or country of residence does not establish your nationality."/>
          </p>
        </label>
        <label className="block text-sm">
          <TranslatedText text={"Medical visa category"} />
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setChecked((v) => v.filter((x) => x !== "eligibility"));
            }}
            className="editorial-field mt-2"
          >
            <option value="e-M1 V">
              <TranslatedText text={"M-1 / e-Medical · Conventional treatment"} />
            </option>
            <option value="e-M3 V">
              <TranslatedText text={"M-3 / e-AYUSH · AYUSH treatment"} />
            </option>
          </select>
        </label>
        <p className="text-sm leading-relaxed text-slate-500">
          <TranslatedText
            text={
              "Choose the category offered for your nationality and treatment plan on the government portal."
            }
          />
        </p>
        <label className="flex items-center gap-3 text-sm">
          <LocalizedInput
            type="checkbox"
            checked={companion}
            onChange={(e) => setCompanion(e.target.checked)}
          />
          <TranslatedText text={"Travelling with an attendant"} />
        </label>
        <a
          href="https://indianvisaonline.gov.in/evisa/tvoa.html"
          target="_blank"
          rel="noopener noreferrer"
          className="editorial-button"
        >
          <TranslatedText text={"Official visa portal ↗"} />
        </a>
      </aside>
      <section>
        <div className="flex justify-between border-b border-slate-200/80 pb-4">
          <h2 className="text-xl font-medium">
            <TranslatedText text={"Your document checklist"} />
          </h2>
          <span className="text-sm text-slate-500" aria-live="polite">
            {docs.filter((d) => checked.includes(d.id)).length} / {docs.length}
          </span>
        </div>
        <div className="divide-y divide-slate-200/70">
          {docs.map((d) => (
            <label
              key={d.id}
              className="flex cursor-pointer items-start gap-4 py-6"
            >
              <LocalizedInput
                type="checkbox"
                checked={checked.includes(d.id)}
                onChange={(e) =>
                  setChecked((v) =>
                    e.target.checked
                      ? [...v, d.id]
                      : v.filter((x) => x !== d.id),
                  )
                }
                className="mt-1.5 h-4 w-4"
              />
              <span>
                <span className="font-medium">{d.title}</span>
                <span className="mt-2 block text-sm text-slate-500">
                  {d.detail}
                </span>
              </span>
            </label>
          ))}
        </div>
        <div className="mt-5 border-t border-slate-200/80 pt-6">
          <QuoteButton>
            <TranslatedText text={"Request hospital invitation support →"} />
          </QuoteButton>
          <p className="mt-4 text-sm leading-relaxed text-slate-500">
            <TranslatedText
              text={
                "Progress is saved on this device. This checklist does not submit a visa application. Confirm requirements and obtain approval before travel. Source:"
              }
            />{" "}
            <a
              href="https://indianvisaonline.gov.in/evisa/tvoa.html"
              className="underline"
              target="_blank"
              rel="noopener noreferrer"
            >
              <TranslatedText text={"Government of India e-Visa guidance"} />
            </a>
            .
          </p>
        </div>
      </section>
    </div>
  );
}
