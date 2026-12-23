import {headers} from "next/headers";
import {supabaseAdmin} from "@/lib/supabase/admin";

export async function deviceAllowed(actor:string,sid:unknown){
 if(typeof sid!=="string"||!sid)return false;
 const ua=(await headers()).get("user-agent")||"";
 const platform=["Android","iPhone","iPad","Windows","Macintosh","Linux"].find(v=>ua.includes(v))||"Other";
 const browser=ua.includes("Edg/")?"Edge":ua.includes("Firefox/")?"Firefox":ua.includes("Chrome/")?"Chrome":ua.includes("Safari/")?"Safari":"Browser";
 const {data,error}=await supabaseAdmin.rpc("mb_device_access",{actor,sid,platform_name:platform+" · "+browser});
 if(error)throw Error("Unable to verify this device.");
 return data===true;
}
