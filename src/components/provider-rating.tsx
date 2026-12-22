import {UiCopy} from "@/components/ui-copy";
import snapshots from "@/data/provider-ratings.json";
import { Star } from "@/components/ui-icons";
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
  const score = Math.max(0, Math.min(5, rating / best * 5));
  return <div className="provider-rating" aria-label={`${score.toFixed(1)} out of 5, ${count.toLocaleString("en")} public reviews`} title="Public review score, not a measure of clinical outcomes.">
    <span className="provider-rating-stars" aria-hidden="true">{Array.from({length:5},(_,index)=>{
      // Clip each yellow star independently: 4.5 gives four full + one half.
      const fill=Math.round(Math.max(0,Math.min(1,score-index))*10000)/100;
      return <span className="provider-rating-star" key={index}><Star size={17} strokeWidth={1.2} fill="currentColor" /><span className="provider-rating-star-fill" style={{width:`${fill}%`}}><Star size={17} strokeWidth={1.2} fill="currentColor" /></span></span>;
    })}</span>
    <strong>{score.toFixed(1)}</strong><span>({count.toLocaleString("en")} <UiCopy value="reviews)"/></span>
  </div>;
}
