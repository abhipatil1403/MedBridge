import {UiCopy} from "@/components/ui-copy";
import Link from 'next/link';
import {createClient} from '@/lib/supabase/server';
export const dynamic='force-dynamic';
export default async function ProviderDataPage(){
 const db=await createClient();
 const {data,error}=await db.from('catalogue_provider_provenance').select('target_id,target_kind,source_url,official_url,attribution,license,reviewed_at,service_claims').order('reviewed_at',{ascending:false}).limit(100);
 return <main className="mx-auto max-w-5xl px-6 py-16 text-[#0B1F3A]">
  <Link href="/hospitals"><UiCopy value="Browse hospitals →"/></Link><h1 className="mt-8 text-4xl font-medium"><UiCopy value="Provider data and sources"/></h1>
  <p className="mt-6 leading-relaxed"><UiCopy value="Discovered listings are reviewed before publication. Source review records where a listing came from; it does not certify medical credentials, accreditation or treatment suitability. Unknown prices and ratings are left blank."/></p>
  <p className="mt-4 leading-relaxed"><UiCopy value="Map discovery uses © OpenStreetMap contributors, available under the"/> <a className="underline" href="https://www.openstreetmap.org/copyright"><UiCopy value="Open Database License"/></a>. City samples are incomplete and may contain duplicate branches. Individual doctors require an official identity and registration reference; map practices alone are insufficient.</p>
  <h2 className="mt-10 text-2xl font-medium"><UiCopy value="Recent reviewed catalogue additions and links"/></h2>
  {error ? <p className="mt-6"><UiCopy value="Provider provenance is not available yet."/></p> : !data?.length ? <p className="mt-6"><UiCopy value="No provider discoveries have been published through the review pipeline yet."/></p> : <ul className="mt-6 divide-y">{data.map((r,i)=><li className="py-5" key={i}><p>{r.target_kind} <UiCopy value="· reviewed"/> {new Date(r.reviewed_at).toISOString().slice(0,10)}</p><p>{r.attribution} · {r.license}</p><a className="mr-5 underline" href={r.source_url} target="_blank" rel="noopener noreferrer"><UiCopy value="Discovery source"/></a><a className="underline" href={r.official_url} target="_blank" rel="noopener noreferrer"><UiCopy value="Official reference"/></a></li>)}</ul>}
 </main>;
}
