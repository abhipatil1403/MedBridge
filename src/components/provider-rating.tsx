import snapshots from "@/data/provider-ratings.json";
import { MessageSquare } from "lucide-react";
type RatingRecord={ rating:number; count:number; source:string; checkedAt:string; best:number };
export function ProviderRating({provider}:{provider:{source_url?:string|null;public_rating?:number|null;public_review_count?:number|null;retrieved_at?:string|null}}){
  const cached=(snapshots as Record<string,RatingRecord>)[provider.source_url||""];
  const rating=cached?.rating??provider.public_rating;
  const count=cached?.count??provider.public_review_count;
  const source=cached?.source??provider.source_url;
  const best=cached?.best??5;
  const checked=cached?.checkedAt??provider.retrieved_at;
  if(!rating||!Number.isFinite(rating)||rating<1||rating>best||!count||count<1||!source||!checked)return null;
  let url:URL;try{url=new URL(source);if(url.protocol!=="https:")return null;}catch{return null;}
  const date=new Date(checked);if(!Number.isFinite(date.getTime()))return null;
  return <a className="provider-rating" href={url.href} target="_blank" rel="noopener noreferrer" title={`Public reviews from ${url.hostname}. Recorded ${date.toISOString().slice(0,10)}. Not a measure of clinical outcomes.`}><MessageSquare size={15} strokeWidth={1.35} aria-hidden="true" /><strong>{rating.toFixed(1)}/{best}</strong><span>{count.toLocaleString("en")} reviews · {url.hostname.replace(/^www\./,"")}</span><small>Recorded {date.toISOString().slice(0,10)}</small></a>;
}
