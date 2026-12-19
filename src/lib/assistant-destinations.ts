import { INDIAN_HUBS, ORIGINS } from "./travel-hubs";

const shortcuts: [RegExp,string,string][] = [
  [/report vault|my reports|medical documents/i,"My report vault","/profile/reports"],
  [/appointments/i,"Appointments","/patient/tools/appointments"],
  [/family access|caregivers/i,"Family access","/workspace/caregivers"],
  [/sharing history/i,"Sharing history","/workspace/sharing"],
  [/privacy requests/i,"Privacy requests","/workspace/privacy"],
  [/payments|obligations/i,"Payments","/workspace/finance"],
  [/patient intake/i,"Patient intake","/workspace/intake"],
  [/care plan/i,"Care plan","/workspace/care"],
  [/support|resolutions/i,"Support","/workspace/support"],
  [/account security/i,"Account security","/profile/security"],
  [/neuro[ -]?rehab/i,"Neurorehabilitation","/neuro-rehab"],
  [/recovery packages|recovery plans/i,"Recovery plans","/recovery-packages"],
  [/second opinion/i,"Second opinion","/second-opinion"],
  [/video consult/i,"Video consultation","/video-consult"],
  [/patient stories/i,"Patient stories","/patient-stories"],
  [/insights/i,"Care insights","/insights"],
  [/compare options/i,"Compare options","/compare"],
  [/travel concierge|airport pickup|interpreter|local transport/i,"Travel concierge","/travel-concierge"],
  [/about medbridge|about us/i,"About MedBridge","/about-us"],
  [/partner with/i,"Partner with us","/partner-with-us"],
  [/provider data/i,"Provider data","/provider-data"],
];

const card = (title:string,href:string) => ({type:"navigation" as const,title,href,auto:false});
export function assistantDestination(message:string,previous: {href?:string}[] = []) {
  const text = message.trim().replace(/\bbengaluru\b/gi,"Bangalore");
  if (/^(?:please )?(?:open|show me|take me to|go to|where (?:is|are)|navigate to)\b/i.test(text)) {
    const match = shortcuts.find(([pattern]) => pattern.test(text));
    if (match) return {content:"Use the link below to open "+match[1]+".", cards:[card(match[1],match[2])]};
  }
  const last = previous.filter(c=>typeof c.href==="string" && c.href.startsWith("/book-flights?"));
  const follow = last.length && /^(?:from |on |depart|return|for \d|[1-9] (?:adults|people|guests)|\d{4}-|to |in |pune\b|mumbai\b|delhi\b|bangalore\b|chennai\b|hyderabad\b)/i.test(text)
    && !/\b(hospitals?|doctors?|cases?|specialists?|treatments?|quotes?)\b/i.test(text);
  if (/^Start a care case for me/i.test(text)) return;
  const trip = /\b(plan (?:my |a )?(?:medical )?trip|arrange everything|travel plan|itinerary)\b/i.test(text);
  const flights = trip || /\b(flights?|airfare|air tickets?|fly|flying)\b/i.test(text);
  const hotels = trip || /\b(hotels?|accommodations?|lodging|places? to stay|stays|stay (?:in|near|at))\b/i.test(text)
    && !/\bhospital stays?\b/i.test(text);
  if (!flights && !hotels && !follow) return;
  if (/\b(cancel|refund|reschedule|hospital stays?|length of stay|discharge|missed flight|inpatient stays?|how long|flight number|create a case)\b/i.test(text)) return;
  const q = new URLSearchParams(follow ? last[0].href!.split("?")[1] : "");
  const origin = ORIGINS.find(o=>new RegExp("\\bfrom\\s+("+o.city.replace(/ Heathrow| JFK| \/ Kampala/,"")+"|"+o.code+")\\b","i").test(text));
  if (origin) q.set("from",origin.code);
  const dest = INDIAN_HUBS.find(h=>h.code!==origin?.code && new RegExp("\\b("+h.city+"|"+h.code+")\\b","i").test(text));
  if (dest) q.set("to",dest.code);
  const hub = INDIAN_HUBS.find(h=>h.code===q.get("to"));
  const dates = text.match(/\b\d{4}-\d{2}-\d{2}\b/g) || [];
  if (dates.some(d=>!Number.isFinite(Date.parse(d)) || !new Date(d).toISOString().startsWith(d)))
    return {content:"Please check the calendar dates and use YYYY-MM-DD.",cards:last.map(c=>card("Review travel search",c.href!))};
  if (dates[0]) q.set(/^(return|check.out)/i.test(text) ? "end":"depart",dates[0]);
  if (dates[1]) q.set("end",dates[1]);
  const count = text.match(/\b([1-9])\s*(?:people|travell?ers|adults|passengers|guests)\b/i);
  if (count) q.set("people",count[1]);
  const wantFlight = flights || !!follow && last.some(c=>c.href!.includes("tab=flights"));
  const wantHotel = hotels || !!follow && last.some(c=>c.href!.includes("tab=hotels"));
  const missing = [wantFlight && !q.has("from") && "departure airport",!q.has("depart") && "travel dates (YYYY-MM-DD)",wantHotel && !q.has("end") && "check-out date",!q.has("people") && "number of travellers"].filter(Boolean);
  const label = hub ? " · "+hub.city : "";
  if (q.has("depart") && q.has("end") && q.get("end")! <= q.get("depart")!)
    return {content:"Please give an end date after the start date.",cards:last.map(c=>card("Review travel search",c.href!))};
  const link = (tab:string) => { q.set("tab",tab); return "/book-flights?"+q.toString(); };
  return {
    content: [
      hub ? "Destination: "+hub.city+" ("+hub.code+")." : "Which destination should I use? Available cities: "+INDIAN_HUBS.map(h=>h.city).join(", ")+".",
      missing.length ? "Please share your "+missing.join(", ")+"." : "",
      wantHotel ? "You can enter a hospital or neighbourhood under Stays." : "",
      "Check the form defaults before searching. Travel partners show live prices and availability. I can’t rank or book them here.",
    ].filter(Boolean).join(" "),
    cards: !hub ? [card("Travel concierge","/travel-concierge"), ...[
      ...(wantFlight ? [card("Choose flight destination",link("flights"))] : []),
      ...(wantHotel ? [card("Choose stay destination",link("hotels"))] : []),
    ]] : [
      ...(wantFlight ? [card("Search flights"+label,link("flights"))]:[]),
      ...(wantHotel ? [card("Find stays"+label,link("hotels"))]:[]),
    ],
  };
}
