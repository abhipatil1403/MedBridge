"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {UiCopy} from "@/components/ui-copy";
import { ActionArrow } from "@/components/action-arrow";
import { FeedbackMessage } from "@/components/feedback";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { FileText, FolderHeart, Check } from "@/components/ui-icons";
import { reportGuidance, reportRelevance } from "@/lib/report-guidance";
export type VaultDocument = {
  id: string;
  file_name: string;
  label: string;
  group_name: string;
  description: string;
  tags: string[];
  file_size: number;
  created_at: string;
};
export function ReportPicker({
  condition,
  onFile,
  selected,
  onSelect,
  saveNew,
  onSaveNew,
}: {
  condition: string;
  onFile?: (file: File | null) => void;
  selected: string[];
  onSelect: (ids: string[]) => void;
  saveNew?: boolean;
  onSaveNew?: (value: boolean) => void;
}) {
  const {t:uiLabel}=useInterfaceLanguage();
  const [docs, setDocs] = useState<VaultDocument[]>([]),
    [query, setQuery] = useState(""),
    [signedIn, setSignedIn] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    fetch("/api/reports", { cache: "no-store" })
      .then(async (r) => {
        if (r.status === 401) return;
        const d = await r.json();
        if (!r.ok) throw Error(d.error);
        if (active) {
          setDocs(d.documents);
          setSignedIn(true);
        }
      })
      .catch(() => {
        if (active)
          setError(
            "Saved reports could not be loaded. You can still upload a file or retry from your vault.",
          );
      });
    return () => {
      active = false;
    };
  }, []);
  const guidance = reportGuidance(condition);
  const shown = useMemo(
    () =>
      docs
        .filter((d) =>
          [d.label, d.group_name, d.description, ...d.tags]
            .join(" ")
            .toLowerCase()
            .includes(query.toLowerCase()),
        )
        .sort(
          (a, b) =>
            reportRelevance(b, condition) - reportRelevance(a, condition),
        ),
    [docs, query, condition],
  );
  return (
    <section
      className="space-y-4 rounded-2xl border border-slate-200 bg-[#f5f8f6] p-4"
      aria-label={uiLabel("Optional medical reports")}
    >
      <div className="flex gap-2 text-[#0b5c4c]">
        <FileText size={20} />
        <h3 className="text-base font-medium">
          <UiCopy value="Reports to support your request"/>{" "}
          <span className="text-sm font-normal"><UiCopy value="· optional"/></span>
        </h3>
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium">{guidance.title}</p>
        <ul className="space-y-1 text-sm leading-6 text-slate-600">
          {guidance.reports.map((s) => (
            <li key={s} className="flex gap-2">
              <Check size={14} className="mt-1 shrink-0" />
              {s}
            </li>
          ))}
        </ul>
        <p className="text-xs leading-6 text-slate-500">
          <UiCopy value="Share only records you already have. You can continue without reports. Your specialist confirms what is relevant; do not arrange new tests just to submit this request."/>
        </p>
      </div>
      {onFile && (
        <label className="block text-sm">
          <UiCopy value="Upload a report"/>{" "}
          <input
            type="file"
            name="file"
            accept=".pdf,.png,.jpg,.jpeg,.txt"
            className="mt-2 w-full text-sm"
            onChange={(e) => onFile(e.target.files?.[0] || null)}
          />
          <span className="mt-1 block text-xs text-slate-500">
            <UiCopy value="PDF, JPG, PNG or TXT · up to 20 MB"/>
          </span>
        </label>
      )}
      {signedIn && onSaveNew && (
        <label className="flex items-start gap-2 text-sm text-slate-600">
          <input
            type="checkbox"
            checked={!!saveNew}
            onChange={(e) => onSaveNew(e.target.checked)}
            className="mt-1"
          />
          <UiCopy value="Also save the new upload privately in my vault for future use."/>
        </label>
      )}
      {signedIn && (
        <div className="space-y-3 border-t border-slate-200 pt-3">
          <div className="flex items-center justify-between gap-3">
            <h4 className="flex items-center gap-2 text-sm font-medium">
              <FolderHeart size={18} />
              <UiCopy value="Use a saved report"/>
            </h4>
            <Link href="/profile/reports" className="text-xs text-[#0b5c4c]">
              <UiCopy value="Manage vault"/> <ActionArrow />
            </Link>
          </div>
          {docs.length > 0 ? (
            <>
              <input
                aria-label={uiLabel("Search saved reports")}
                placeholder={uiLabel("Search name, group, tags or your saved notes")}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="editorial-field"
              />
              <div className="max-h-60 space-y-2 overflow-y-auto">
                {shown.map((d) => (
                  <label
                    key={d.id}
                    className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-white p-3"
                  >
                    <input
                      type="checkbox"
                      className="mt-1"
                      checked={selected.includes(d.id)}
                      onChange={() =>
                        onSelect(
                          selected.includes(d.id)
                            ? selected.filter((id) => id !== d.id)
                            : [...selected, d.id],
                        )
                      }
                    />
                    <span className="min-w-0">
                      <strong className="block break-words text-sm font-medium">
                        {d.label}
                      </strong>
                      <span className="text-xs text-[#0b5c4c]">
                        {d.group_name}
                        {d.tags.length ? " · " + d.tags.join(", ") : ""}
                      </span>
                      {d.description && (
                        <span className="mt-1 block text-xs leading-5 text-slate-500">
                          {d.description}
                        </span>
                      )}
                      {reportRelevance(d, condition) > 0 && (
                        <span className="mt-1 block text-xs text-[#0b5c4c]">
                          <UiCopy value="Matches the details you saved"/>
                        </span>
                      )}
                    </span>
                  </label>
                ))}
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-500">
              <UiCopy value="Your vault is empty. Save reports here or add them from your profile."/>
            </p>
          )}
          <p className="text-xs leading-5 text-slate-500">
            <UiCopy value="Only reports you select are copied to this case and shared with its authorised care team. Your other vault files stay private."/>
          </p>
        </div>
      )}
      {error && (
        <FeedbackMessage role="status" className="text-xs text-amber-700">
          {error}
        </FeedbackMessage>
      )}
    </section>
  );
}
