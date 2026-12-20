// Only merge complete labels. Qualifiers, limits and quantities stay distinct.
const groups = [
  ["physiotherapy","physical therapy"],["icu","intensive care unit"],
  ["medicines","medications"],["anaesthesia","anesthesia"],
  ["follow-up consultation","follow up consultation"],["accommodation","lodging"],
];
const clean=(s:string)=>s.toLowerCase().trim().replace(/\s+/g," ");
export function quoteLabel(s:string){
  const label=clean(s);
  return groups.find(g=>g.includes(label))?.[0]??label;
}

const discovery = [
  ["stroke recovery","neurorehabilitation","stroke rehabilitation"],
  ["cabg","coronary artery bypass","cardiac bypass","heart bypass"],
  ["ivf","in vitro fertilisation","in vitro fertilization"],
  ["renal transplant","kidney transplant"],["hepatic transplant","liver transplant"],
  ["tkr","total knee replacement","total knee arthroplasty"],
  ["thr","total hip replacement","total hip arthroplasty"],
  ["oncology","cancer"],["cardiology","heart disease"],
  ["orthopaedics","orthopedics"],["neurorehabilitation","neuro rehab"],
  ["angioplasty","percutaneous coronary intervention"],["dialysis","haemodialysis","hemodialysis"],
];
export function matchesTreatment(query:string,fields:unknown[]){
  const text=clean(fields.join(" ")), key=clean(query);
  return text.includes(key)||discovery.some(g=>g.includes(key)&&g.some(word=>
    word.length<=4?text.split(/[^a-z]+/).includes(word):text.includes(word)));
}
