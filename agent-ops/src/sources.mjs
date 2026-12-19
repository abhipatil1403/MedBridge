import { load } from "cheerio";
import robotsParser from "robots-parser";
import { sourceRequest, retryAfter } from "./network.mjs";
import { sourcePolicy, hash, plainError } from "./policy.mjs";
import { value, iso } from "./config.mjs";
import { collectProviders } from './provider-discovery.mjs';
const excerpt = (v) =>
  String(v || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 900);
export const DEFAULT_SOURCES = [
  {
    name: "Europe PMC · care coordination research",
    kind: "europe_pmc",
    url: "https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=%22care%20coordination%22%20OPEN_ACCESS%3AY%20sort_date%3Ay&format=json&pageSize=20&resultType=lite",
    permission_url: "https://europepmc.org/RestfulWebService",
    permission_note:
      "Documented public REST API. Store bibliographic metadata and links only; no full text or article images.",
    interval_seconds: 21600,
    requests_per_day: 4,
  },
  {
    name: "World Bank · out-of-pocket health expenditure",
    kind: "world_bank",
    url: "https://api.worldbank.org/v2/country/IN;US;AE;GB;SG/indicator/SH.XPD.OOPC.CH.ZS?format=json&per_page=20&mrnev=1",
    permission_url:
      "https://datahelpdesk.worldbank.org/knowledgebase/articles/889392-about-the-indicators-api-documentation",
    permission_note:
      "Documented public Indicators API. Attribute World Bank and preserve indicator/year; this is not a procedure price.",
    interval_seconds: 86400,
    requests_per_day: 1,
  },
  {
    name: "ClinicalTrials.gov · care transition studies",
    kind: "clinical_trials",
    url: "https://clinicaltrials.gov/api/v2/studies?query.cond=care%20coordination&format=json&pageSize=10",
    permission_url: "https://clinicaltrials.gov/data-api/about-api",
    permission_note:
      "Official public API. Store study identifier, title and status only. Trial registration is not medical endorsement or treatment eligibility.",
    interval_seconds: 86400,
    requests_per_day: 1,
  },
];
export function parseSource(source, body) {
  if (source.kind === "europe_pmc") {
    const data = JSON.parse(body);
    if (!Array.isArray(data.resultList?.result))
      throw plainError("SOURCE_SCHEMA", "Europe PMC response schema changed");
    return data.resultList.result
      .slice(0, 40)
      .map((p) => ({
        external_id: `${p.source}:${p.id}`,
        title: excerpt(p.title),
        url: `https://europepmc.org/article/${encodeURIComponent(p.source)}/${encodeURIComponent(p.id)}`,
        excerpt: excerpt(
          `${p.authorString || ""}. ${p.journalTitle || ""} (${p.pubYear || ""}). Bibliographic reference; review the original study before using its findings.`,
        ),
        metadata: {
          type: "research_metadata",
          doi: p.doi || null,
          year: p.pubYear || null,
          is_open_access: p.isOpenAccess === "Y",
          clinical_endorsement: false,
        },
      }));
  }
  if (source.kind === "world_bank") {
    const data = JSON.parse(body);
    if (!Array.isArray(data[1]))
      throw plainError("SOURCE_SCHEMA", "World Bank response schema changed");
    return data[1]
      .slice(0, 40)
      .map((p) => ({
        external_id: `${p.countryiso3code}:${p.indicator?.id}:${p.date}`,
        title: excerpt(
          `${p.country?.value}: ${p.indicator?.value} (${p.date})`,
        ),
        url: `https://data.worldbank.org/indicator/${encodeURIComponent(p.indicator?.id || "")}?locations=${encodeURIComponent(p.country?.id || "")}`,
        excerpt: excerpt(
          `Reported value: ${p.value ?? "unavailable"}. Year: ${p.date}. Country-level indicator, not a hospital treatment price.`,
        ),
        metadata: {
          type: "health_indicator",
          country: p.country?.value,
          year: p.date,
          value: p.value,
          indicator: p.indicator?.id,
          attribution: "World Bank",
        },
      }));
  }
  if (source.kind === "clinical_trials") {
    const data = JSON.parse(body);
    if (!Array.isArray(data.studies))
      throw plainError(
        "SOURCE_SCHEMA",
        "ClinicalTrials.gov response schema changed",
      );
    return data.studies.slice(0, 40).map((p) => {
      const s = p.protocolSection;
      return {
        external_id: s.identificationModule.nctId,
        title: excerpt(s.identificationModule.briefTitle),
        url: `https://clinicaltrials.gov/study/${s.identificationModule.nctId}`,
        excerpt: excerpt(
          `Registry status: ${s.statusModule?.overallStatus || "not listed"}. A study record is not an endorsement or an invitation to treatment.`,
        ),
        metadata: {
          type: "trial_registry",
          status: s.statusModule?.overallStatus,
          clinical_endorsement: false,
        },
      };
    });
  }
  const $ = load(body);
  $("script,style,nav,footer,header,noscript").remove();
  const nodes = $(
    source.config?.selector || "main article,main section,article",
  );
  if (!nodes.length)
    throw plainError(
      "SOURCE_SCHEMA",
      "Reviewed source selector no longer matches",
    );
  return nodes
    .slice(0, source.config?.max_items || 10)
    .toArray()
    .map((node, i) => {
      const title = excerpt(
        $(node).find("h1,h2,h3").first().text() || $("title").text(),
      );
      const summary = excerpt($(node).find("p").first().text());
      return {
        external_id: hash(title || String(i)),
        title,
        url: source.url,
        excerpt: summary.slice(0, 500),
        metadata: {
          type: "official_source_excerpt",
          copyright: "Short attributed excerpt; no images or full text copied",
        },
      };
    })
    .filter((p) => p.title && p.excerpt);
}
const sourceRevision = s => hash({ url: s.url, kind: s.kind, config: s.config || {}, terms_reviewed_at: s.terms_reviewed_at, permission_url: s.permission_url, permission_note: s.permission_note, enabled: s.enabled });

async function storeSourceBatch(ctx, source, batch, key) {
  sourcePolicy(source, ctx.config.allowedHosts);
  if (batch.revision !== sourceRevision(source))
    throw plainError("SOURCE_CHANGED", "Source policy changed; the buffered sample cannot be reused.");
  while (batch.cursor < batch.records.length) {
    ctx.checkBudget?.();
    const record = batch.records[batch.cursor];
    const contentHash = hash({ title: record.title, excerpt: record.excerpt, metadata: record.metadata });
    const existing = value(await ctx.db.from("agent_ops_evidence").select("id,content_hash").eq("source_id", source.id).eq("external_id", record.external_id).maybeSingle());
    if (existing?.content_hash === contentHash)
      value(await ctx.db.from("agent_ops_evidence").update({ fetched_at: iso() }).eq("id", existing.id));
    else {
      value(await ctx.db.from("agent_ops_evidence").upsert({ ...record, source_id: source.id, content_hash: contentHash, review_status: "pending", reviewed_by: null, fetched_at: iso() }, { onConflict: "source_id,external_id" }));
      batch.count++;
    }
    batch.cursor++;
    if(ctx.job?.id)value(await ctx.db.from('agent_ops_run_outputs').upsert({job_id:ctx.job.id,kind:'evidence',ref:source.id+':'+record.external_id,title:record.title,detail:record.excerpt,source_url:record.url},{onConflict:'job_id,kind,ref'}));
    // Save each completed record, not only the entire fetched source.
    await ctx.saveCheckpoint();
  }
  delete ctx.checkpoint[key];
  return { collected: batch.count };
}

export async function collectSource(ctx, source, { request = sourceRequest } = {}) {
  if (['osm_providers','official_providers'].includes(source.kind)) return collectProviders(ctx,source,{request});
  const key = "source-batch:" + source.id;
  if (source.enabled === false) {
    if (ctx.checkpoint) delete ctx.checkpoint[key];
    return { skipped: true, reason: "disabled" };
  }
  if (ctx.config.freeMode && ctx.checkpoint?.[key])
    return storeSourceBatch(ctx, source, ctx.checkpoint[key], key);
  const claimed = value(
    await ctx.db.rpc("mb_agent_source_claim", { p_id: source.id }),
  );
  if (!claimed) return { skipped: true };
  let next = claimed.interval_seconds,
    error = null,
    headers = {},
    count = 0;
  try {
    sourcePolicy(claimed, ctx.config.allowedHosts);
    if (claimed.kind === "html") {
      const origin = new URL(claimed.url).origin;
      const robots = await request(origin + "/robots.txt", ctx.config, {
        maxBytes: 250000,
      });
      if (robots.status !== 200)
        throw plainError(
          "ROBOTS_UNAVAILABLE",
          "A readable robots.txt is required for HTML collection",
        );
      const rules = robotsParser(origin + "/robots.txt", robots.body);
      if (rules.isAllowed(claimed.url, ctx.config.userAgent) !== true)
        throw plainError(
          "ROBOTS_DENIED",
          "Robots policy does not permit collection",
        );
      const delay = rules.getCrawlDelay(ctx.config.userAgent) || 0;
      if (delay > 0)
        await new Promise((r) => setTimeout(r, Math.min(10000, delay * 1000)));
      if (delay > 10)
        throw plainError(
          "ROBOTS_DELAY",
          "Crawl delay exceeds this bounded collector; choose a feed/API instead",
        );
    }
    const result = await request(claimed.url, ctx.config, {
      headers: {
        ...(claimed.etag ? { "If-None-Match": claimed.etag } : {}),
        ...(claimed.last_modified
          ? { "If-Modified-Since": claimed.last_modified }
          : {}),
      },
    });
    if (result.status === 429) {
      next = retryAfter(result.headers["retry-after"]);
      throw plainError("SOURCE_RATE_LIMIT", "Source requested a slower retry");
    }
    if (result.status === 304) return { unchanged: true };
    if (result.status !== 200)
      throw plainError(
        "SOURCE_HTTP_" + result.status,
        "Source did not return a successful response",
      );
    // Source collection is always a bounded sample, never a claim of exhaustive coverage.
    const records = parseSource(claimed, result.body).slice(0, ctx.config.freeMode ? 5 : 40);
    if (ctx.config.freeMode) {
      const batch = { revision: sourceRevision(claimed), records, cursor: 0, count: 0 };
      ctx.checkpoint[key] = batch;
      // Once the public metadata sample is durable, resume it without charging
      // another HTTP request or skipping it due to next_fetch_at.
      await ctx.saveCheckpoint();
      const stored = await storeSourceBatch(ctx, claimed, batch, key);
      headers = { etag: result.headers.etag || null, last_modified: result.headers["last-modified"] || null };
      return stored;
    }
    for (const record of records) {
      const contentHash = hash({
        title: record.title,
        excerpt: record.excerpt,
        metadata: record.metadata,
      });
      const existing = value(
        await ctx.db
          .from("agent_ops_evidence")
          .select("id,content_hash")
          .eq("source_id", claimed.id)
          .eq("external_id", record.external_id)
          .maybeSingle(),
      );
      if (existing?.content_hash === contentHash) {
        value(
          await ctx.db
            .from("agent_ops_evidence")
            .update({ fetched_at: iso() })
            .eq("id", existing.id),
        );
        continue;
      }
      value(
        await ctx.db
          .from("agent_ops_evidence")
          .upsert(
            {
              ...record,
              source_id: claimed.id,
              content_hash: contentHash,
              review_status: "pending",
              reviewed_by: null,
              fetched_at: iso(),
            },
            { onConflict: "source_id,external_id" },
          ),
      );
      count++;
      if(ctx.job?.id)value(await ctx.db.from('agent_ops_run_outputs').upsert({job_id:ctx.job.id,kind:'evidence',ref:claimed.id+':'+record.external_id,title:record.title,detail:record.excerpt,source_url:record.url},{onConflict:'job_id,kind,ref'}));
    }
    headers = {
      etag: result.headers.etag || null,
      last_modified: result.headers["last-modified"] || null,
    };
    return { collected: count };
  } catch (e) {
    error = e.code === "SERVERLESS_YIELD" ? null : ctx.config.signal?.aborted ? "SOURCE_TIMEOUT" : e.code || "SOURCE_FETCH_FAILED";
    next = Math.max(
      next,
      Math.min(86400, 600 * 2 ** Math.min(7, claimed.failures)),
    );
    throw e;
  } finally {
    value(
      await (ctx.config.controlDb || ctx.db)
        .from("agent_ops_sources")
        .update({
          ...headers,
          last_fetched_at: iso(),
          next_fetch_at: new Date(Date.now() + next * 1000).toISOString(),
          failures: error ? claimed.failures + 1 : 0,
          last_error: error,
          lease_token: null,
          lease_until: null,
        })
        .eq("id", claimed.id)
        .eq("lease_token", claimed.lease_token),
    );
  }
}
