"use client";
import {UiCopy} from "@/components/ui-copy";
import { csvCell } from "@/lib/journey-planning";

type ListingRow = {
  title?: string | null;
  category?: string | null;
  city?: string | null;
  country?: string | null;
  price?: number | null;
  currency?: string | null;
  price_unit?: string | null;
  status?: string | null;
  is_active?: boolean | null;
};

export function PartnerExportButton({ listings }: { listings: ListingRow[] }) {
  if (!listings.length) return null;
  function download() {
    const rows: unknown[][] = [
      ["Title", "Category", "City", "Country", "Price", "Currency", "Unit", "Status", "Active"],
      ...listings.map((l) => [
        l.title || "",
        l.category || "",
        l.city || "",
        l.country || "",
        l.price ?? "",
        l.currency || "",
        l.price_unit || "",
        l.status || "",
        l.is_active === false ? "No" : "Yes",
      ]),
    ];
    const csv = "\uFEFF" + rows.map((r) => r.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "medbridge-partner-listings.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <button type="button" onClick={download} className="editorial-button-outline text-xs">
      <UiCopy value="Export listings CSV"/>
    </button>
  );
}
