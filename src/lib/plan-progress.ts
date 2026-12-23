export type Step={text:string;after:number[];state:"waiting"|"running"|"failed"|"answered"|"done";attempts:number;started?:number};
export function updatePlan(previous:Step[],p:{action:string;lines?:string[];index?:number},now=Date.now()):Step[]{
 const deny=():never=>{throw Error("Invalid plan transition")};
 if(p.action==="answered"||p.action==="failed"){
  const i=p.index??-1;
  if(!Number.isInteger(i)||previous[i]?.state!=="running")return deny();
  return previous.map((s,j)=>j===i?{...s,state:p.action as "answered"|"failed"}:s);
 }
 if(previous.some(s=>s.state==="running"&&now-(s.started||0)<180000))return deny();
 if(p.action==="clear")return [];
 if(p.action==="create"){
  const lines=p.lines;
  if(previous.length||!Array.isArray(lines)||!lines.length||lines.length>12)return deny();
  return lines.map((line,i)=>{
   if(typeof line!=="string"||!line.trim()||line.length>1500)return deny();
   const prefix=line.match(/^\[([0-9, ]+)\]\s*/);
   const after=prefix?[...new Set(prefix[1].split(",").map(n=>Number(n)-1))]:i?[i-1]:[];
   if(after.some(j=>!Number.isInteger(j)||j<0||j>=i)||!line.slice(prefix?.[0].length||0).trim())return deny();
   return {text:line.slice(prefix?.[0].length||0).trim(),after,state:"waiting",attempts:0};
  });
 }
 const steps=previous.map(s=>({...s}));
 const i=p.index??-1,s=steps[i];
 if(!Number.isInteger(i)||!s)return deny();
 if(p.action==="start"&&["waiting","failed","running"].includes(s.state)&&s.after.every(j=>steps[j]?.state==="done")&&s.attempts<4){
  s.state="running";s.started=now;s.attempts++;
 }else if(p.action==="confirm"&&s.state==="answered")s.state="done";
 else if(p.action==="retry"&&s.state==="answered")s.state="failed";
 else return deny();
 return steps;
}
