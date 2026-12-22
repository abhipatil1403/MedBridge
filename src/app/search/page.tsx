import {UiCopy} from "@/components/ui-copy";
import { ActionArrow } from "@/components/action-arrow";
import { PageHeading } from "@/components/page-heading";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { HospitalCard, SpecialistRow } from "@/components/public-cards";
import { PackageRows } from "@/components/provider-detail";
export const dynamic = "force-dynamic";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; tab?: string }>;
}) {
  const { q = "", tab = "all" } = await searchParams;
  const query = q.trim().slice(0, 120).toLowerCase();
  const [h, d, c] = await Promise.all([
    supabaseAdmin
      .from("hospitals")
      .select("*,cost_estimates(*)")
      .neq("cost_estimates.compliance", "BLOCKED")
      .eq("cost_estimates.is_active", true)
      .is("cost_estimates.deleted_at", null)
      .neq("compliance", "BLOCKED")
      .eq("is_active", true)
      .is("deleted_at", null)
      .neq("verification", "Disputed"),
    supabaseAdmin
      .from("doctors")
      .select("*")
      .neq("compliance", "BLOCKED")
      .eq("is_active", true)
      .is("deleted_at", null)
      .neq("verification", "Disputed"),
    supabaseAdmin
      .from("cost_estimates")
      .select("*,hospital:hospitals!inner(*)")
      .neq("compliance", "BLOCKED")
      .eq("is_active", true)
      .is("deleted_at", null)
      .neq("hospital.compliance", "BLOCKED")
      .eq("hospital.is_active", true)
      .is("hospital.deleted_at", null)
      .neq("hospital.verification", "Disputed"),
  ]);
  if (h.error || d.error || c.error) throw new Error("Search unavailable");
  const hospitals = (h.data || []).filter((r) =>
    [r.name, r.city, r.summary].join(" ").toLowerCase().includes(query),
  );
  const doctors = (d.data || []).filter((r) =>
    [r.full_name, r.city, r.specialty, r.hospital_affiliation_name]
      .join(" ")
      .toLowerCase()
      .includes(query),
  );
  const costs = (c.data || []).filter((r) =>
    [r.treatment_name, r.specialty_name]
      .join(" ")
      .toLowerCase()
      .includes(query),
  );
  return (
    <div className="editorial-page">
      <header className="mb-10">
        <p className="editorial-eyebrow"><UiCopy value="Find your care"/></p>
        <PageHeading className="editorial-title">Explore the directory.</PageHeading>
      </header>
      <form className="mb-10 flex flex-wrap gap-3">
        <input
          name="q"
          aria-label="Search care"
          defaultValue={q}
          placeholder="Hospital, specialist or treatment"
          className="editorial-field max-w-xl"
        />
        <select
          name="tab"
          aria-label="Search category"
          defaultValue={tab}
          className="editorial-field w-auto"
        >
          <option value="all">All results</option>
          <option value="hospitals">Hospitals</option>
          <option value="doctors">Specialists</option>
          <option value="treatments">Treatments</option>
        </select>
        <button className="editorial-button"><UiCopy value="Search"/> <ActionArrow /></button>
      </form>
      {["all", "hospitals"].includes(tab) && (
        <section className="mb-12">
          <h2 className="mb-6 text-2xl font-medium">
            <UiCopy value="Hospitals"/>{" "}
            <span className="text-sm text-slate-500">({hospitals.length})</span>
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {hospitals.slice(0, 12).map((h) => (
              <HospitalCard key={h.id} hospital={h} />
            ))}
          </div>
        </section>
      )}
      {["all", "doctors"].includes(tab) && (
        <section className="mb-12">
          <h2 className="text-2xl font-medium">
            <UiCopy value="Specialists"/>{" "}
            <span className="text-sm text-slate-500">({doctors.length})</span>
          </h2>
          {doctors.slice(0, 12).map((d) => (
            <SpecialistRow key={d.id} doctor={d} />
          ))}
        </section>
      )}
      {["all", "treatments"].includes(tab) && (
        <section>
          <h2 className="text-2xl font-medium">
            <UiCopy value="Treatments"/>{" "}
            <span className="text-sm text-slate-500">({costs.length})</span>
          </h2>
          <PackageRows costs={costs.slice(0, 12)} />
        </section>
      )}
      {!hospitals.length && !doctors.length && !costs.length && (
        <p className="text-slate-500">
          <UiCopy value="No matching results. Try a city or specialty."/>
        </p>
      )}
    </div>
  );
}
