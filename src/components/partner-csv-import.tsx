"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {FeedbackMessage} from "@/components/feedback";
import {UiCopy} from "@/components/ui-copy";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { responseJson } from "@/lib/http-response";
import { SERVICE_CURRENCIES } from "@/lib/partner-marketplace";

type ParsedListing = {
  row: number;
  title: string;
  description: string;
  city: string;
  country: string;
  price: string;
  currency: string;
  priceUnit: string;
  error?: string;
};

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"' && inQuotes && line[i + 1] === '"') {
      cur += '"';
      i++;
    } else if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === "," && !inQuotes) {
      out.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

export function PartnerCsvImport({
  businessId,
  category,
  existingTitles,
}: {
  businessId: string;
  category: string;
  existingTitles: string[];
}) {
  const {t:uiLabel}=useInterfaceLanguage();
  const router = useRouter();
  const [rows, setRows] = useState<ParsedListing[]>([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const existingSet = new Set(existingTitles.map((t) => t.toLowerCase().trim()));

  function parseInput(raw: string) {
    const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (!lines.length) {
      setRows([]);
      return;
    }
    const start = /^title\s*,/i.test(lines[0]) ? 1 : 0;
    if (lines.length - start > 25) {
      setRows([]);
      setStatus("Choose a file with at most 25 listings. No rows were submitted.");
      return;
    }
    const seen = new Set<string>();
    const parsed: ParsedListing[] = lines.slice(start, start + 25).map((line, i) => {
      const [title = "", description = "", city = "", country = "India", price = "", currency = "INR", price_unit = "per service"] = splitCsvLine(line);
      const upperCurrency = (currency || "INR").toUpperCase();
      const key = title.toLowerCase().trim();
      let error = "";
      if (title.length < 3) error = "Title too short";
      else if (description.length < 20) error = "Description needs 20+ characters";
      else if (!city) error = "City required";
      else if (!SERVICE_CURRENCIES.includes(upperCurrency)) error = `Unsupported currency (${upperCurrency})`;
      else if (price && (!Number.isFinite(Number(price)) || Number(price) < 0)) error = "Invalid price";
      else if (existingSet.has(key)) error = "Duplicate of existing listing";
      else if (seen.has(key)) error = "Duplicate in CSV";
      seen.add(key);
      return { row: i + 1, title, description, city, country: country || "India", price, currency: upperCurrency, priceUnit: price_unit || "per service", error: error || undefined };
    });
    setRows(parsed);
    setStatus("");
  }

  async function submitValid() {
    const valid = rows.filter((r) => !r.error);
    if (!valid.length || busy) return;
    if (!window.confirm(`Submit ${valid.length} listing(s) for admin review?`)) return;
    setBusy(true);
    const submitted = new Set<number>();
    const failed: string[] = [];
    for (const r of valid) {
      try {
        await responseJson(
          await fetch("/api/partners", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "save-listing",
              businessId,
              category,
              title: r.title,
              description: r.description,
              city: r.city,
              country: r.country,
              price: r.price ? Number(r.price) : undefined,
              currency: r.currency,
              price_unit: r.priceUnit,
            }),
          }),
        );
        submitted.add(r.row);
      } catch (e) {
        failed.push(`Row ${r.row}: ${(e as Error).message}`);
      }
    }
    setBusy(false);
    setStatus(`Submitted ${submitted.size} listing(s) for review.${failed.length ? " Errors: " + failed.join(" · ") : ""}`);
    if (submitted.size) {
      setRows(current => current.filter(row => !submitted.has(row.row)));
      router.refresh();
    }
  }

  const validCount = rows.filter((r) => !r.error).length;
  return (
    <details className="rounded-2xl border border-slate-200 bg-white p-5 text-sm space-y-3">
      <summary className="cursor-pointer font-medium text-[#0B5C4C]">Bulk import listings from CSV (preview &amp; validate)</summary>
      <p className="text-[#475569]">
        <UiCopy value="Columns:"/> <code>title,description,city,country,price,currency,priceUnit</code> <UiCopy value="(up to 25 rows). Category is automatically set to"/> <strong>{category}</strong>. Every imported listing awaits admin approval.
      </p>
      <textarea
        rows={4}
        placeholder={uiLabel("Airport Sedan Transfer,Private AC sedan pickup from airport to hospital or hotel,Pune,India,1800,INR,per trip")}
        disabled={busy} className="editorial-field bg-white"
        onChange={(e) => parseInput(e.target.value)}
      />
      {!!rows.length && (
        <div className="overflow-x-auto">
          <table className="w-full text-start">
            <thead>
              <tr className="border-b border-slate-200 text-[#475569]">
                <th className="py-1 pr-2">#</th>
                <th className="py-1 pr-2"><UiCopy value="Title"/></th>
                <th className="py-1 pr-2"><UiCopy value="City"/></th>
                <th className="py-1 pr-2"><UiCopy value="Price"/></th>
                <th className="py-1"><UiCopy value="Check"/></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.row} className="border-b border-slate-100">
                  <td className="py-1 pr-2">{r.row}</td>
                  <td className="py-1 pr-2 font-medium text-[#0B1F3A]">{r.title || "—"}</td>
                  <td className="py-1 pr-2">{r.city || "—"}</td>
                  <td className="py-1 pr-2">{r.price ? `${r.currency} ${r.price}` : uiLabel("On request")}</td>
                  <td className={r.error ? "py-1 text-red-700" : "py-1 text-[#0B5C4C]"}>{r.error || "Ready"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={busy || validCount === 0} onClick={() => void submitValid()} className="editorial-button-outline">
          {busy ? uiLabel("Submitting…") : `Submit ${validCount} valid listing(s) for review`}
        </button>
        {status && <FeedbackMessage role="status">{status}</FeedbackMessage>}
      </div>
    </details>
  );
}
