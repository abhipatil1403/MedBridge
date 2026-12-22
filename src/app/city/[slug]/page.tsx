import {UiCopy} from "@/components/ui-copy";
import { ActionArrow } from "@/components/action-arrow";
import { PageHeading } from "@/components/page-heading";
import { notFound } from "next/navigation";
import Link from "@/components/workspace-link";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getCityData } from "@/lib/city-data";
import { HospitalCard, SpecialistRow } from "@/components/public-cards";
import { SmartMedicalImage } from "@/components/smart-image";
export const dynamic = "force-dynamic";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const c = getCityData((await params).slug);
  return {
    title: (c ? "Care in " + c.name : "City not found") + " | MedBridge India",
  };
}
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const city = getCityData((await params).slug);
  if (!city) notFound();
  const [h, d] = await Promise.all([
    supabaseAdmin
      .from("hospitals")
      .select("*,cost_estimates(*)")
      .neq("cost_estimates.compliance", "BLOCKED")
      .eq("cost_estimates.is_active", true)
      .is("cost_estimates.deleted_at", null)
      .ilike("city", "%" + city.dbCityFilter + "%")
      .neq("compliance", "BLOCKED")
      .eq("is_active", true)
      .is("deleted_at", null)
      .neq("verification", "Disputed"),
    supabaseAdmin
      .from("doctors")
      .select("*")
      .ilike("city", "%" + city.dbCityFilter + "%")
      .neq("compliance", "BLOCKED")
      .eq("is_active", true)
      .is("deleted_at", null)
      .neq("verification", "Disputed"),
  ]);
  if (h.error || d.error) throw new Error("City catalog unavailable");
  return (
    <div className="editorial-page">
      <header className="grid items-center gap-10 lg:grid-cols-2">
        <div>
          <p className="editorial-eyebrow"><UiCopy value="India care hubs"/></p>
          <PageHeading className="editorial-title">
            Find your care
            <br />
            in {city.name}.
          </PageHeading>
          <p className="mt-5 text-slate-500">
            <UiCopy value="Explore hospitals, specialists and travel options in one place."/>
          </p>
          <Link
            href={"/book-flights?city=" + encodeURIComponent(city.name)}
            className="mt-6 inline-block text-[#0B5C4C]"
          >
            Plan flights & stays <ActionArrow />
          </Link>
        </div>
        <SmartMedicalImage
          src={city.heroImage}
          alt={city.name + " care destination"}
          entityType="scene"
          aspectRatio="16/10"
          priority
          wrapperClassName="rounded-2xl"
        />
      </header>
      <section className="mt-14">
        <h2 className="mb-6 text-2xl font-medium"><UiCopy value="Hospitals in"/> {city.name}</h2>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {h.data?.map((h) => (
            <HospitalCard key={h.id} hospital={h} />
          ))}
        </div>
        {!h.data?.length && (
          <p className="text-slate-500"><UiCopy value="No hospitals currently listed."/></p>
        )}
      </section>
      <section className="mt-14">
        <h2 className="text-2xl font-medium"><UiCopy value="Meet the specialists"/></h2>
        {d.data?.slice(0, 12).map((d) => (
          <SpecialistRow key={d.id} doctor={d} />
        ))}
      </section>
    </div>
  );
}
