import {UiCopy} from "@/components/ui-copy";
import Link from "@/components/workspace-link";
import { PageHeading } from "@/components/page-heading";
import { TranslatedText } from "@/components/translated-text";
import { CONDITION_DIRECTORY, searchConditions } from "@/lib/condition-directory";

export const metadata = {
  title: "Conditions & care pathways | MedBridge India",
  description:
    "Explore health conditions to discover relevant specialties, published hospitals, specialists, checklists and recovery options.",
};

export default async function ConditionsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const params = await searchParams;
  const query = (params.q || "").trim();
  const category = (params.category || "").trim();
  const categories = [...new Set(CONDITION_DIRECTORY.map((c) => c.category))];
  const filtered = searchConditions(query).filter(
    (c) => !category || c.category === category,
  );

  return (
    <div className="editorial-page">
      <header className="public-page-heading">
        <p className="editorial-eyebrow">
          <TranslatedText text="Conditions & pathways" />
        </p>
        <PageHeading className="editorial-title">
          <TranslatedText text="Explore care by condition" />
        </PageHeading>
        <p className="mt-5 max-w-2xl text-slate-500">
          <TranslatedText text="Start from a condition to find relevant specialties, preparation checklists, published hospitals and specialists." />
        </p>
        <p className="mt-3 text-xs text-[#475569]">
          <UiCopy value="Navigation taxonomy only — not medical advice or diagnosis. Qualified specialists confirm clinical suitability."/>
        </p>
      </header>

      <section className="mx-auto max-w-[1120px] space-y-6">
        <form method="get" className="flex flex-wrap gap-3">
          <input
            type="search"
            name="q"
            defaultValue={query}
            placeholder="Search condition or synonym (e.g. stroke, CABG, knee)"
            className="editorial-field max-w-md flex-1"
            aria-label="Search conditions"
          />
          {category && <input type="hidden" name="category" value={category} />}
          <button type="submit" className="editorial-button">
            <UiCopy value="Search"/>
          </button>
          {(query || category) && (
            <Link href="/conditions" className="editorial-button-outline">
              <UiCopy value="Clear"/>
            </Link>
          )}
        </form>

        <nav className="flex flex-wrap gap-2" aria-label="Condition categories">
          <Link
            href={query ? `/conditions?q=${encodeURIComponent(query)}` : "/conditions"}
            className={`mb-filter rounded-full border px-4 py-1.5 text-sm ${!category ? "border-[#0B5C4C] bg-[#eff7f3] text-[#0B5C4C] font-medium" : "border-slate-200 bg-white text-[#475569]"}`}
          >
            <UiCopy value="All"/>
          </Link>
          {categories.map((cat) => (
            <Link
              key={cat}
              href={`/conditions?category=${encodeURIComponent(cat)}${query ? `&q=${encodeURIComponent(query)}` : ""}`}
              className={`mb-filter rounded-full border px-4 py-1.5 text-sm ${category === cat ? "border-[#0B5C4C] bg-[#eff7f3] text-[#0B5C4C] font-medium" : "border-slate-200 bg-white text-[#475569]"}`}
            >
              {cat}
            </Link>
          ))}
        </nav>

        {!filtered.length ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-[#475569]">
            No condition matched &ldquo;{query}&rdquo;. Try browsing{" "}
            <Link className="partner-text-link" href="/treatments">
              <UiCopy value="treatments"/>
            </Link>{" "}
            <UiCopy value="or"/>{" "}
            <Link className="partner-text-link" href="/doctors">
              <UiCopy value="specialists"/>
            </Link>
            .
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filtered.map((item) => (
              <article
                key={item.slug}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 space-y-4"
              >
                <div className="space-y-2">
                  <p className="text-xs font-medium text-[#0B5C4C]">
                    {item.category}
                  </p>
                  <h2 className="text-xl font-medium tracking-tight text-[#0B1F3A]">
                    <Link
                      href={`/conditions/${item.slug}`}
                      className="hover:underline"
                    >
                      {item.name}
                    </Link>
                  </h2>
                  <p className="text-sm leading-6 text-[#475569]">
                    {item.summary}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {item.specialties.slice(0, 3).map((spec) => (
                      <span
                        key={spec}
                        className="rounded-full border border-slate-200 bg-[#FAFAF9] px-2.5 py-0.5 text-xs text-[#475569]"
                      >
                        {spec}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <Link
                    href={`/conditions/${item.slug}`}
                    className="partner-text-link text-sm"
                  >
                    View pathway, hospitals &amp; checklist
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
