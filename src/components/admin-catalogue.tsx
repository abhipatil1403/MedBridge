"use client";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import { confirmAction } from "@/components/confirmation-provider";
import { Toggle } from "./toggle";
import { FeedbackMessage } from "@/components/feedback";
import {
  TranslatedText,
  LocalizedInput,
  LocalizedTextarea,
} from "@/components/translated-text";
import { useCallback, useEffect, useState } from "react";
import Link from "@/components/workspace-link";
import { useRouter } from "next/navigation";
import { EditorialDialog } from "./editorial-dialog";
import {
  catalogueFields,
  catalogueName,
  type CatalogueKind,
} from "@/lib/catalogue-admin";
const labels: Record<CatalogueKind, string> = {
  hospitals: "Hospitals",
  doctors: "Specialists",
  treatments: "Treatments",
  prices: "Hospital prices",
};

export function AdminCatalogue({ kind }: { kind: CatalogueKind }) {
  const {t:uiLabel}=useInterfaceLanguage();
  const router = useRouter();
  const [rows, setRows] = useState<any[]>([]),
    [hospitals, setHospitals] = useState<any[]>([]),
    [search, setSearch] = useState(""),
    [filter, setFilter] = useState("current"),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [loaded, setLoaded] = useState(false),
    [editing, setEditing] = useState<any>(null),
    [deleting, setDeleting] = useState<any>(null),
    [confirmed, setConfirmed] = useState(""),
    [notice, setNotice] = useState("");
  const load = useCallback(async () => {
    setError("");
    try {
      const r = await fetch(`/api/admin/catalogue?kind=${kind}`, {
        cache: "no-store",
      });
      const data = await r.json();
      if (!r.ok) throw Error(data.error);
      setRows(data.rows);
      setHospitals(data.hospitals);
      setLoaded(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Catalogue unavailable.");
    }
  }, [kind]);
  useEffect(() => {
    setLoaded(false);
    setEditing(null);
    setDeleting(null);
    void load();
  }, [load]);
  async function save(action: string, row: any, changes?: any) {
    if (busy) return;
    if (
      action === "visibility" &&
      row?.is_active &&
      !(await confirmAction({
        title: "Hide this catalogue record?",
        message: `${catalogueName(row)} will be removed from public listings and new enquiries. Existing care records are retained.`,
        label: "Hide record",
      }))
    )
      return;
    if (
      action === "update" &&
      changes &&
      (changes.compliance === "BLOCKED" ||
        changes.verification === "Disputed") &&
      !(await confirmAction({
        title: "Block this profile from public listings?",
        message:
          "Patients will no longer be able to make new enquiries through this profile. Existing care records are retained.",
        label: "Confirm restriction",
      }))
    )
      return;
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/admin/catalogue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind,
          action,
          id: row?.id,
          version: row?.catalogue_version,
          changes,
          isActive: !row?.is_active,
          confirmName: confirmed,
        }),
      });
      const data = await r.json();
      if (!r.ok) throw Error(data.error);
      setRows((old) =>
        action === "create"
          ? [data.record, ...old]
          : old.map((x) => (x.id === data.record.id ? data.record : x)),
      );
      setEditing(null);
      setDeleting(null);
      setConfirmed("");
      setNotice(
        action === "delete"
          ? "Removed from the catalogue. Existing patient records are retained."
          : action === "create"
            ? "Record created as hidden. Review it before making it visible."
            : "Changes saved.",
      );
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Changes were not saved.");
    } finally {
      setBusy(false);
    }
  }
  const displayed = rows.filter((r) => {
    const state = r.deleted_at
      ? "deleted"
      : !r.is_active
        ? "hidden"
        : r.compliance === "BLOCKED" || r.verification === "Disputed"
          ? "blocked"
          : "visible";
    return (
      (filter === "all" ||
        (filter === "current" && state !== "deleted") ||
        filter === state) &&
      [
        catalogueName(r),
        r.city,
        r.specialty,
        r.specialty_name,
        r.hospital_affiliation_name,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase())
    );
  });
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-3">
        {Object.entries(labels).map(([k, label]) => (
          <Link
            key={k}
            href={`/admin/catalogue/${k}`}
            aria-current={k === kind ? "page" : undefined}
            className={`rounded-full border px-4 py-2 text-sm ${k === kind ? "border-[#0B5C4C] bg-[#edf5ef] text-[#0B5C4C]" : "border-slate-200 bg-white text-slate-600"}`}
          >
            <TranslatedText text={label || ""} />
          </Link>
        ))}
      </div>
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5">
        <label className="min-w-48 flex-1 text-sm">
          <TranslatedText text={"Search"} />
          <LocalizedInput
            className="editorial-field mt-2"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Find ${labels[kind].toLowerCase()}`}
          />
        </label>
        <label className="text-sm">
          <TranslatedText text={"Visibility"} />
          <select
            className="editorial-field mt-2"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="current">
              <TranslatedText text={"Current records"} />
            </option>
            <option value="visible">
              <TranslatedText text={"Visible"} />
            </option>
            <option value="hidden">
              <TranslatedText text={"Hidden"} />
            </option>
            <option value="deleted">
              <TranslatedText text={"Removed"} />
            </option>
            <option value="all">
              <TranslatedText text={"All records"} />
            </option>
          </select>
        </label>
        <button
          className="editorial-button"
          onClick={() => {
            setEditing({});
            setError("");
          }}
        >
          <TranslatedText text={"Add"} />{" "}
          {kind === "doctors"
            ? uiLabel("specialist")
            : kind === "hospitals"
              ? "hospital"
              : kind === "treatments"
                ? "treatment"
                : "hospital price"}
        </button>
      </div>
      {notice && (
        <FeedbackMessage role="status" className="text-sm text-[#0B5C4C]">
          {notice}
        </FeedbackMessage>
      )}
      {error && !editing && !deleting && (
        <p role="alert" className="text-sm text-rose-700">
          <FeedbackMessage role="alert">{error}</FeedbackMessage>{" "}
          <button className="underline" onClick={load}>
            <TranslatedText text={"Reload"} />
          </button>
        </p>
      )}
      {!loaded ? (
        <div className="grid gap-3" aria-label={uiLabel("Loading catalogue")}>
          {[1, 2, 3].map((x) => (
            <div
              key={x}
              className="h-20 animate-pulse rounded-xl bg-slate-100"
            />
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
              <tr>
                <th className="p-4">
                  <TranslatedText text={"Name"} />
                </th>
                <th className="p-4">
                  <TranslatedText text={"Details"} />
                </th>
                <th className="p-4">
                  <TranslatedText text={"Visibility"} />
                </th>
                <th className="p-4">
                  <TranslatedText text={"Actions"} />
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displayed.map((row) => (
                <tr key={row.id}>
                  <td className="max-w-xs p-4 font-medium">
                    {catalogueName(row)}
                  </td>
                  <td className="max-w-xs p-4 text-slate-500">
                    {[
                      row.city,
                      row.specialty || row.specialty_name,
                      kind === "prices"
                        ? hospitals.find((h) => h.id === row.hospital_id)?.name
                        : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}{" "}
                    {row.compliance === "BLOCKED" && (
                      <span className="block text-xs text-amber-700">
                        <TranslatedText
                          text={
                            "Blocked by review; visibility alone will not publish this record."
                          }
                        />
                      </span>
                    )}
                  </td>
                  <td className="p-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs ${row.deleted_at ? "bg-slate-100 text-slate-500" : row.is_active ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800"}`}
                    >
                      {row.deleted_at
                        ? uiLabel("Removed")
                        : !row.is_active
                          ? "Hidden"
                          : row.compliance === "BLOCKED" ||
                              row.verification === "Disputed"
                            ? "Blocked by review"
                            : "Visible"}
                    </span>
                  </td>
                  <td className="p-4">
                    {!row.deleted_at && (
                      <div className="flex flex-wrap gap-4">
                        <button
                          className="text-[#0B5C4C] underline"
                          disabled={busy}
                          onClick={() => {
                            setEditing(row);
                            setError("");
                          }}
                        >
                          <TranslatedText text={"Edit"} />
                        </button>
                        <Toggle
                          checked={!!row.is_active}
                          disabled={busy}
                          onChange={() => save("visibility", row)}
                          label={`Portal visibility for ${catalogueName(row)}`}
                          onLabel="Visible"
                          offLabel="Hidden"
                        />
                        <button
                          className="text-rose-700 underline"
                          disabled={busy}
                          onClick={() => {
                            setDeleting(row);
                            setConfirmed("");
                            setError("");
                          }}
                        >
                          <TranslatedText text={"Delete"} />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!displayed.length && (
            <p className="p-8 text-sm text-slate-500">
              <TranslatedText text={"No matching records."} />
            </p>
          )}
        </div>
      )}
      <EditorialDialog
        open={!!editing}
        onClose={() => !busy && setEditing(null)}
        title={`${editing?.id ? "Edit" : "Add"} ${kind === "prices" ? "hospital price" : kind === "doctors" ? "specialist" : kind === "hospitals" ? "hospital" : "treatment"}`}
        busy={busy}
        wide
      >
        {editing && (
          <form
            key={editing.id || "new"}
            onSubmit={(e) => {
              e.preventDefault();
              void save(
                editing.id ? "update" : "create",
                editing,
                Object.fromEntries(new FormData(e.currentTarget)),
              );
            }}
            className="grid gap-5 sm:grid-cols-2"
          >
            {catalogueFields[kind].map((field) => (
              <label
                key={field.key}
                className={`text-sm ${field.type === "textarea" || field.type === "lines" ? "sm:col-span-2" : ""}`}
              >
                <TranslatedText text={field.label || ""} />
                {field.required && " *"}
                {field.type === "hospital" ? (
                  <select
                    name={field.key}
                    defaultValue={editing[field.key] || ""}
                    required={field.required}
                    className="editorial-field mt-2"
                  >
                    <option value="">
                      <TranslatedText text={"No hospital selected"} />
                    </option>
                    {hospitals.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name} · {h.city}
                      </option>
                    ))}
                  </select>
                ) : field.type === "textarea" || field.type === "lines" ? (
                  <LocalizedTextarea
                    rows={3}
                    name={field.key}
                    defaultValue={
                      Array.isArray(editing[field.key])
                        ? editing[field.key].join("\n")
                        : editing[field.key] || ""
                    }
                    required={field.required}
                    className="editorial-field mt-2"
                  />
                ) : (
                  <LocalizedInput
                    name={field.key}
                    type={field.type === "number" ? "number" : "text"}
                    min={field.type === "number" ? 0 : undefined}
                    step={
                      field.key.includes("cost") || field.key.includes("fee")
                        ? "0.01"
                        : 1
                    }
                    defaultValue={
                      Array.isArray(editing[field.key])
                        ? editing[field.key].join(", ")
                        : (editing[field.key] ?? "")
                    }
                    required={field.required}
                    className="editorial-field mt-2"
                  />
                )}
              </label>
            ))}
            {error && (
              <FeedbackMessage
                role="alert"
                className="text-sm text-rose-700 sm:col-span-2"
              >
                {error}
              </FeedbackMessage>
            )}
            <div className="flex flex-wrap gap-3 sm:col-span-2">
              <button disabled={busy} className="editorial-button">
                {busy ? uiLabel("Saving…") : uiLabel("Save changes")}
              </button>
              <button
                type="button"
                disabled={busy}
                className="rounded-full border border-slate-200 px-5 py-2 text-sm"
                onClick={() => setEditing(null)}
              >
                <TranslatedText text={"Cancel"} />
              </button>
            </div>
          </form>
        )}
      </EditorialDialog>
      <EditorialDialog
        open={!!deleting}
        onClose={() => !busy && setDeleting(null)}
        title="Delete catalogue record"
        busy={busy}
      >
        <p className="text-sm leading-7 text-slate-600">
          <TranslatedText
            text={
              "This removes the record from public listings and new enquiries. Existing patient cases, quotes and documents will be retained."
            }
          />
        </p>
        <p className="mt-4 text-sm">
          <TranslatedText text={"Type"} />
          <strong>{deleting && catalogueName(deleting)}</strong>{" "}
          <TranslatedText text={"to confirm."} />
        </p>
        <LocalizedInput
          className="editorial-field mt-3"
          aria-label="Confirm record name"
          value={confirmed}
          onChange={(e) => setConfirmed(e.target.value)}
        />
        {error && (
          <FeedbackMessage
            role="alert"
            className="mt-3 text-sm text-rose-700"
          >
            {error}
          </FeedbackMessage>
        )}
        <div className="mt-5 flex gap-4">
          <button
            className="rounded-full bg-rose-700 px-5 py-3 text-sm text-white disabled:opacity-50"
            disabled={
              busy || !deleting || confirmed !== catalogueName(deleting)
            }
            onClick={() => save("delete", deleting)}
          >
            {busy ? uiLabel("Removing…") : uiLabel("Delete record")}
          </button>
          <button disabled={busy} onClick={() => setDeleting(null)}>
            <TranslatedText text={"Cancel"} />
          </button>
        </div>
      </EditorialDialog>
    </div>
  );
}
