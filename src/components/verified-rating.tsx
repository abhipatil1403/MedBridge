import {UiCopy} from "@/components/ui-copy";
import { supabaseAdmin as db } from "@/lib/supabase/admin";

export async function VerifiedRating({kind,id}:{kind:"doctor"|"hospital";id:string}){
  const {data,count,error}=await db.from("care_ratings").select(kind+"_rating",{count:"exact"}).eq(kind+"_id",id);
  if(error || !count || !data?.length || count!==data.length) return null;
  const average=data.reduce((sum,row:any)=>sum+Number(row[kind+"_rating"]),0)/count;
  return <aside className="mx-auto max-w-[1120px] px-6 py-3 text-sm text-[#0B5C4C]">
    <strong>{average.toFixed(1)} / 5</strong> <UiCopy value="from"/> {count} <UiCopy value="completed MedBridge"/> {count===1?"consultation":"consultations"} · {kind} <UiCopy value="rating"/>
  </aside>;
}
