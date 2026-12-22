import {UiCopy} from "@/components/ui-copy";
import { ActionArrow } from "@/components/action-arrow";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeading } from "@/components/page-heading";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
export const dynamic = "force-dynamic";
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const result = await db
    .from("agent_ops_publications")
    .select("title,summary,body,citations,published_at")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  if (result.error)
    throw Error("This article could not be loaded. Please retry.");
  if (!result.data) notFound();
  const a = result.data;
  const citations = Array.isArray(a.citations)
    ? a.citations.filter((c: any) => {
        try {
          return new URL(c.url).protocol === "https:";
        } catch {
          return false;
        }
      })
    : [];
  return (
    <article className="editorial-page space-y-8">
      <Link href="/insights" className="text-sm text-[#0b5c4c]">
        <UiCopy value="← Care insights"/>
      </Link>
      <header className="public-page-heading">
        <p className="editorial-eyebrow"><UiCopy value="Reviewed care insights"/></p>
        <PageHeading>{a.title}</PageHeading>
        <p>{a.summary}</p>
        <p className="text-xs text-slate-500">
          <UiCopy value="Published"/>{" "}
          {new Date(a.published_at).toLocaleDateString("en", {
            dateStyle: "medium",
            timeZone: "UTC",
          })}{" "}
          <UiCopy value="· source-linked editorial review"/>
        </p>
      </header>
      <div className="max-w-3xl whitespace-pre-wrap text-base leading-8 text-slate-600">
        {a.body}
      </div>
      <section className="max-w-3xl space-y-4 border-t border-slate-200 pt-6">
        <h2 className="text-xl font-medium"><UiCopy value="Sources behind this article"/></h2>
        <ul className="space-y-3">
          {citations.map((c: any) => (
            <li key={c.id}>
              <a
                href={c.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-[#0b5c4c]"
              >
                {String(c.title)} <ActionArrow external />
              </a>
            </li>
          ))}
        </ul>
        <p className="text-xs leading-6 text-slate-500">
          <UiCopy value="General education, not a diagnosis or treatment recommendation. Source publication, registry inclusion and editorial review do not establish clinical suitability, hospital accreditation or treatment outcomes."/>
        </p>
      </section>
    </article>
  );
}
