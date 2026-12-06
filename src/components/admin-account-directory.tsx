"use client";
import { useMemo, useState } from "react";
import { useLanguage } from "@/context/language-context";
import Link from "./workspace-link";

export type AccountRow = {
  id: string;
  full_name: string;
  email?: string | null;
  role: string;
  is_active: boolean;
  affiliated_hospital_id?: string | null;
  hospital?: { name: string } | null;
  created_at?: string;
};
const roleName = (role: string) =>
  role.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());
export function AdminAccountDirectory({
  profiles,
}: {
  profiles: AccountRow[];
}) {
  const { t } = useLanguage();
  const [query, setQuery] = useState(""),
    [role, setRole] = useState(""),
    [status, setStatus] = useState(""),
    [hospital, setHospital] = useState(""),
    [sort, setSort] = useState("newest");
  const roles = [...new Set(profiles.map((p) => p.role))].sort();
  const hospitals = [
    ...new Map(
      profiles
        .filter((p) => p.affiliated_hospital_id)
        .map((p) => [
          p.affiliated_hospital_id!,
          p.hospital?.name || "Hospital",
        ]),
    ).entries(),
  ].sort((a, b) => a[1].localeCompare(b[1]));
  const shown = useMemo(
    () =>
      profiles
        .filter(
          (p) =>
            (!role || p.role === role) &&
            (!status || p.is_active === (status === "active")) &&
            (!hospital ||
              (hospital === "none"
                ? !p.affiliated_hospital_id
                : p.affiliated_hospital_id === hospital)) &&
            `${p.full_name} ${p.email || ""} ${p.hospital?.name || ""}`
              .toLowerCase()
              .includes(query.trim().toLowerCase()),
        )
        .sort((a, b) =>
          sort === "name"
            ? a.full_name.localeCompare(b.full_name)
            : sort === "oldest"
              ? (a.created_at || "").localeCompare(b.created_at || "")
              : (b.created_at || "").localeCompare(a.created_at || ""),
        ),
    [profiles, query, role, status, hospital, sort],
  );
  return (
    <section className="account-directory">
      <div className="directory-filter-panel">
        <label>
          {t("Search accounts")}
          <input
            type="search"
            className="editorial-field mt-2"
            placeholder={t("Name, email or hospital")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <label>
          {t("Role")}
          <select
            className="editorial-field mt-2"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          >
            <option value="">{t("All roles")}</option>
            {roles.map((r) => (
              <option key={r} value={r}>
                {t(roleName(r))}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t("Status")}
          <select
            className="editorial-field mt-2"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">{t("All statuses")}</option>
            <option value="active">{t("Active")}</option>
            <option value="inactive">{t("Inactive")}</option>
          </select>
        </label>
        <label>
          {t("Hospital")}
          <select
            className="editorial-field mt-2"
            value={hospital}
            onChange={(e) => setHospital(e.target.value)}
          >
            <option value="">{t("All hospitals")}</option>
            <option value="none">{t("No hospital affiliation")}</option>
            {hospitals.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t("Sort by")}
          <select
            className="editorial-field mt-2"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="newest">{t("Newest first")}</option>
            <option value="oldest">{t("Oldest first")}</option>
            <option value="name">{t("Name A–Z")}</option>
          </select>
        </label>
      </div>
      <div className="directory-results-heading">
        <p aria-live="polite">
          {shown.length} {t("of")} {profiles.length} {t("accounts")}
        </p>
        {(query || role || status || hospital || sort !== "newest") && (
          <button
            className="editorial-button-secondary"
            onClick={() => {
              setQuery("");
              setRole("");
              setStatus("");
              setHospital("");
              setSort("newest");
            }}
          >
            {t("Clear filters")}
          </button>
        )}
      </div>
      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#f7f9f8]">
            <tr>
              {["Name & email", "Role", "Status", "Hospital"].map((h) => (
                <th key={h} className="p-4">
                  {t(h)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {shown.map((p) => (
              <tr key={p.id}>
                <td className="p-4">
                  <p className="font-medium">{p.full_name}</p>
                  <p className="text-slate-500 mt-1 break-all">
                    {p.email || t("No email provided")}
                  </p>
                </td>
                <td className="p-4">{t(roleName(p.role))}</td>
                <td className="p-4">
                  <span
                    className={`account-status ${p.is_active ? "is-active" : "is-inactive"}`}
                  >
                    {t(p.is_active ? "Active" : "Inactive")}
                  </span>
                </td>
                <td className="p-4">
                  {p.affiliated_hospital_id ? (
                    <Link
                      className="text-[#0B5C4C] underline underline-offset-4"
                      href={`/admin/providers?hospital=${p.affiliated_hospital_id}`}
                    >
                      {p.hospital?.name || t("Open hospital")}
                    </Link>
                  ) : (
                    "—"
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!shown.length && (
          <div className="workspace-empty">
            <h2>
              {t(
                profiles.length
                  ? "No accounts match your filters."
                  : "No accounts found.",
              )}
            </h2>
            <p>{t("Try another name or adjust the selected filters.")}</p>
          </div>
        )}
      </div>
    </section>
  );
}
