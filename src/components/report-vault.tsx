"use client";
import {ReportReview} from "@/components/care-tools";

import {useLanguage as useInterfaceLanguage} from "@/context/language-context";
import {UiCopy} from "@/components/ui-copy";
import { FeedbackMessage } from "@/components/feedback";
import { useEffect, useState } from "react";
import {
  FolderHeart,
  Plus,
  Search,
  Pencil,
  Trash2,
  ShieldCheck,
} from "@/components/ui-icons";
import { DocumentPreviews } from "./document-previews";
import { EditorialDialog } from "./editorial-dialog";
import { type VaultDocument } from "./report-picker";
import { savePersonalReport, vaultAction } from "@/lib/personal-vault-client";
import { responseJson } from "@/lib/http-response";
export function ReportVault() {
  const {t:uiLabel}=useInterfaceLanguage();
  const [loaded, setLoaded] = useState(false),
    [loadError, setLoadError] = useState("");
  const [docs, setDocs] = useState<VaultDocument[]>([]),
    [query, setQuery] = useState(""),
    [group, setGroup] = useState(""),
    [editing, setEditing] = useState<VaultDocument | "new" | null>(null),
    [remove, setRemove] = useState<VaultDocument | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const [file, setFile] = useState<File | null>(null),
    [label, setLabel] = useState(""),
    [groupName, setGroupName] = useState("My reports"),
    [tags, setTags] = useState(""),
    [description, setDescription] = useState("");
  const [caseReports, setCaseReports] = useState<any[]>([]),
    [caseReport, setCaseReport] = useState("");
  async function load() {
    setLoadError("");
    try {
      const d = await responseJson(
        await fetch("/api/reports", { cache: "no-store" }),
      );
      setDocs(d.documents);
      setLoaded(true);
      const cases = await fetch("/api/reports/case-options");
      if (cases.ok) setCaseReports((await cases.json()).documents);
    } catch (e) {
      setLoadError((e as Error).message);
    }
  }
  useEffect(() => {
    void load();
  }, []);
  function edit(doc: VaultDocument | "new") {
    setEditing(doc);
    setError("");
    setFile(null);
    setLabel(doc === "new" ? "" : doc.label);
    setGroupName(doc === "new" ? "My reports" : doc.group_name);
    setTags(doc === "new" ? "" : doc.tags.join(", "));
    setDescription(doc === "new" ? "" : doc.description);
  }
  const groups = [...new Set(docs.map((d) => d.group_name))].sort();
  const shown = docs.filter(
    (d) =>
      (!group || d.group_name === group) &&
      [d.label, d.file_name, d.group_name, d.description, ...d.tags]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  return (
    <div className="space-y-6">
      <ReportReview/>
      <div className="rounded-2xl border border-[#dce6df] bg-[#f5f8f6] p-5">
        <h2 className="flex items-center gap-2 text-xl font-medium">
          <FolderHeart size={24} />
          <UiCopy value="Your private report vault"/>
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-7 text-slate-500">
          <UiCopy value="Keep your records under names and groups that make sense to you. Reuse selected reports in future enquiries, second opinions and consultations. Saving a file here does not share it with a hospital or specialist."/>
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex min-w-52 flex-1 items-center gap-2">
          <Search size={18} />
          <input
            aria-label={uiLabel("Search your report vault")}
            className="editorial-field"
            placeholder={uiLabel("Search reports, groups, tags or saved notes")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <select
          aria-label={uiLabel("Report group")}
          value={group}
          onChange={(e) => setGroup(e.target.value)}
          className="editorial-field !w-auto"
        >
          <option value="">All groups</option>
          {groups.map((g) => (
            <option key={g}>{g}</option>
          ))}
        </select>
        <button className="editorial-button" onClick={() => edit("new")}>
          <Plus size={16} />
          <UiCopy value="Save a report"/>
        </button>
      </div>
      {error && !editing && (
        <FeedbackMessage role="alert" className="text-sm text-rose-700">
          {error}
        </FeedbackMessage>
      )}
      {notice && (
        <FeedbackMessage role="status" className="text-sm text-[#0b5c4c]">
          {notice}
        </FeedbackMessage>
      )}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((d) => (
          <article
            key={d.id}
            className="portal-panel flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-5"
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs text-[#0b5c4c]">{d.group_name}</p>
                <h3 className="mt-1 break-words text-lg font-medium">
                  {d.label}
                </h3>
              </div>
              <ShieldCheck size={20} className="shrink-0 text-[#0b5c4c]" />
            </div>
            <DocumentPreviews
              files={[
                {
                  id: d.id,
                  file_name: d.file_name,
                  url: "/api/reports?id=" + d.id,
                },
              ]}
            />
            <p className="mt-3 break-words text-xs text-slate-500">
              {d.file_name} · {(d.file_size / 1024 / 1024).toFixed(1)} MB
            </p>
            {d.description && (
              <p className="mt-3 text-sm leading-6 text-slate-600">
                {d.description}
              </p>
            )}
            {d.tags.length > 0 && (
              <p className="mt-2 text-xs text-[#0b5c4c]">
                {d.tags.join(" · ")}
              </p>
            )}
            <div className="mt-auto flex gap-4 border-t border-slate-100 pt-4 text-sm">
              <button
                className="flex items-center gap-1 text-[#0b5c4c]"
                onClick={() => edit(d)}
              >
                <Pencil size={14} />
                <UiCopy value="Edit details"/>
              </button>
              <button
                className="flex items-center gap-1 text-rose-700"
                onClick={() => setRemove(d)}
              >
                <Trash2 size={14} />
                <UiCopy value="Remove"/>
              </button>
            </div>
          </article>
        ))}
      </div>
      {!loaded && !loadError && (
        <p className="workspace-loading" role="status">
          <UiCopy value="Loading your saved reports…"/>
        </p>
      )}
      {loadError && (
        <div className="workspace-load-error" role="alert">
          <p>{loadError}</p>
          <button
            className="editorial-button-secondary"
            onClick={() => void load()}
          >
            <UiCopy value="Try again"/>
          </button>
        </div>
      )}
      {loaded && !shown.length && (
        <p className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
          {docs.length
            ? uiLabel("No matching reports. Try another search or group.")
            : uiLabel("No saved reports yet. Upload one or copy a report from one of your cases below.")}
        </p>
      )}
      {caseReports.length > 0 && (
        <section className="space-y-4 rounded-2xl border border-slate-200 p-5">
          <h2 className="text-lg font-medium"><UiCopy value="Save an existing case report"/></h2>
          <p className="text-sm text-slate-500">
            <UiCopy value="Make a private vault copy for future use. The report remains in its original case."/>
          </p>
          <div className="flex flex-wrap gap-3">
            <select
              aria-label={uiLabel("Choose an existing case report")}
              className="editorial-field flex-1"
              value={caseReport}
              onChange={(e) => setCaseReport(e.target.value)}
            >
              <option value="">Choose a case report</option>
              {caseReports.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.case?.case_number} · {d.file_name}
                </option>
              ))}
            </select>
            <button
              className="editorial-button-outline"
              disabled={!caseReport || busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await vaultAction({
                    action: "save-case",
                    documentId: caseReport,
                    group: "From my cases",
                  });
                  setNotice(
                    "Private copy saved. You can rename it and choose a group.",
                  );
                  await load();
                } catch (e) {
                  setError((e as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              <UiCopy value="Save a private copy"/>
            </button>
          </div>
        </section>
      )}
      <EditorialDialog
        open={!!editing}
        title={
          editing === "new" ? "Save a report privately" : "Edit report details"
        }
        onClose={() => !busy && setEditing(null)}
        busy={busy}
      >
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError("");
            try {
              const metadata = {
                label,
                group: groupName,
                tags: tags
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean),
                description,
              };
              if (editing === "new") {
                if (!file) throw Error("Choose a report file.");
                await savePersonalReport(file, metadata);
              } else if (editing)
                await vaultAction({
                  action: "rename",
                  id: editing.id,
                  ...metadata,
                });
              setEditing(null);
              setNotice("Report saved privately in your vault.");
              await load();
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          {editing === "new" && (
            <label className="block text-sm">
              <UiCopy value="Report file"/>
              <input
                required
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.txt"
                className="mt-2 w-full"
                onChange={(e) => {
                  const f = e.target.files?.[0] || null;
                  setFile(f);
                  if (!label) setLabel(f?.name || "");
                }}
              />
              <span className="mt-1 block text-xs text-slate-500">
                <UiCopy value="PDF, JPG, PNG or TXT · up to 20 MB"/>
              </span>
            </label>
          )}
          <label className="block text-sm">
            <UiCopy value="Report name"/>
            <input
              required
              maxLength={160}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="editorial-field mt-2"
              placeholder={uiLabel("e.g. Cardiology review, June")}
            />
          </label>
          <label className="block text-sm">
            <UiCopy value="Group"/>
            <input
              required
              maxLength={100}
              list="vault-groups"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              className="editorial-field mt-2"
            />
            <datalist id="vault-groups">
              {groups.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </datalist>
          </label>
          <label className="block text-sm">
            <UiCopy value="Tags, separated by commas"/>
            <input
              maxLength={400}
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              className="editorial-field mt-2"
              placeholder={uiLabel("e.g. kidney, blood test")}
            />
          </label>
          <label className="block text-sm">
            <UiCopy value="What this report contains"/>{" "}
            <span className="text-slate-500"><UiCopy value="(your notes, optional)"/></span>
            <textarea
              maxLength={1000}
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="editorial-field mt-2"
              placeholder={uiLabel("Add a note to help you find this report later.")}
            />
          </label>
          {error && (
            <FeedbackMessage
              role="alert"
              className="text-sm text-rose-700"
            >
              {error}
            </FeedbackMessage>
          )}
          <button disabled={busy} className="editorial-button w-full">
            {busy ? uiLabel("Saving…") : uiLabel("Save privately")}
          </button>
        </form>
      </EditorialDialog>
      <EditorialDialog
        open={!!remove}
        title="Remove this vault report?"
        onClose={() => !busy && setRemove(null)}
        busy={busy}
      >
        <p className="text-sm leading-7 text-slate-600">
          <UiCopy value="Remove"/> {remove?.label} <UiCopy value="from your private vault? Copies already shared with your cases remain in those case records."/>
        </p>
        <button
          className="editorial-button mt-5"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await vaultAction({ action: "delete", id: remove?.id });
              setRemove(null);
              setNotice("Report removed from your private vault.");
              await load();
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? uiLabel("Removing…") : uiLabel("Confirm removal")}
        </button>
      </EditorialDialog>
    </div>
  );
}
