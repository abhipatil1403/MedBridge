import {UiCopy} from "@/components/ui-copy";
import {supabaseAdmin as db} from "@/lib/supabase/admin";
export const dynamic="force-dynamic";
import { PageHeading } from "@/components/page-heading";
import { PatientStoriesDirectory } from "@/components/patient-stories-directory";
import { CareContactPanel } from "@/components/care-editorial";
export const metadata={title:"Patient journeys | MedBridge India",description:"Illustrative care journeys showing planning, travel and continuing recovery support."};
export default async function StoriesPage(){
 const reviews=await db.from("mb_requests").select("id,body").eq("kind","public review").eq("state","published").order("changed_at",{ascending:false}).limit(20);
 return <div className="editorial-page care-editorial-page"><header className="care-stories-hero"><p className="editorial-eyebrow"><UiCopy value="Patient journeys"/></p><PageHeading className="editorial-title">The details behind<br />a connected care journey.</PageHeading><p className="care-copy">What can planning, treatment coordination and returning home look like? Explore the practical steps in these example journeys.</p><p className="care-editorial-disclosure">These are illustrative stories with fictional names, not verified patient testimonials or clinical outcomes. Real patient stories will only be published with permission and editorial review.</p></header>{!!reviews.data?.length&&<section className="mx-auto max-w-[1120px] py-10">
 <h2 className="text-2xl">Reviews from completed consultations</h2>
 <p>Anonymous patient feedback, moderated before publication. These are individual experiences.</p>
 <div className="grid gap-4 md:grid-cols-2 mt-5">{reviews.data.map(r=><blockquote key={r.id} className="rounded-2xl bg-white border p-6 break-words">{r.body}</blockquote>)}</div>
 </section>}<PatientStoriesDirectory /><CareContactPanel /></div>;}
