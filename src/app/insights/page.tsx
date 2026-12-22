import {UiCopy} from "@/components/ui-copy";
import { ActionArrow } from "@/components/action-arrow";
import Link from "next/link";
import { PageHeading } from "@/components/page-heading";
import { supabaseAdmin as db } from "@/lib/supabase/admin";
export const dynamic = "force-dynamic";
export const metadata = { title: "Care insights | MedBridge India" };
export default async function Page() {
  const result = await db
    .from("agent_ops_publications")
    .select("slug,title,summary,published_at")
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(50);
  if (result.error)
    throw Error("Care insights could not be loaded. Please retry.");
  return (
    <div className="editorial-page space-y-8">
      <header className="public-page-heading">
        <p className="editorial-eyebrow"><UiCopy value="Care insights"/></p>
        <PageHeading>Clarity for the journey ahead.</PageHeading>
        <p>
          <UiCopy value="Reviewed, source-linked articles to help you prepare questions and understand care coordination."/>
        </p>
      </header>
      <div className="grid gap-5 md:grid-cols-2">
        {result.data.map((article) => (
          <article
            key={article.slug}
            className="rounded-2xl border border-slate-200 bg-white p-6"
          >
            <p className="text-xs text-slate-500">
              {new Date(article.published_at).toLocaleDateString("en", {
                dateStyle: "medium",
                timeZone: "UTC",
              })}
            </p>
            <h2 className="mt-3 text-2xl font-medium tracking-tight">
              {article.title}
            </h2>
            <p className="my-4 text-sm leading-7 text-slate-500">
              {article.summary}
            </p>
            <Link
              href={"/insights/" + article.slug}
              className="text-sm text-[#0b5c4c]"
            >
              <UiCopy value="Read article"/> <ActionArrow />
            </Link>
          </article>
        ))}
      </div>
      {!result.data.length && (
        <p className="rounded-2xl border border-dashed border-slate-300 bg-[#f5f8f6] p-8 text-sm leading-7 text-slate-500">
          <UiCopy value="New articles will appear after evidence and editorial review. You can explore hospitals, specialists and second opinions while the library grows."/>
        </p>
      )}
      <p className="max-w-3xl text-xs leading-6 text-slate-500">
        <UiCopy value="General education, not personalised medical advice. Your treating specialist confirms what applies to your situation."/>
      </p>
    </div>
  );
}
