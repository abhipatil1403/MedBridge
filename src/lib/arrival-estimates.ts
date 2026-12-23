import type {CalendarAppointment} from "./calendar-grid";

// Simulate only a clinician's loaded schedule. Never mix two unassigned clinicians.
export function waitingTimes(items:CalendarAppointment[],now:number) {
 const free=new Map<string,number>(),minutes=new Map<string,number>();
 const start=(v:CalendarAppointment)=>Date.parse(v.starts_at||v.confirmed_slot||"");
 for(const row of items.filter(r=>Number.isFinite(start(r))).sort((a,b)=>start(a)-start(b))){
   const status=row.workflow_state||row.status;
   if(!row.doctor_id||!row.duration_minutes||row.duration_minutes<=0||!["scheduled","confirmed","in_progress","live","checked_in"].includes(status))continue;
   const key=String(row.doctor_id),at=start(row);
   const projected=Math.max(at,free.get(key)||0);
   const end=projected+row.duration_minutes*60000;
   if(end<=now)continue;
   free.set(key,end);
   minutes.set(row.id,Math.ceil(Math.max(0,projected-now)/60000));
 }
 return minutes;
}
