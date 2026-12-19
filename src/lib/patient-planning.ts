export const costs = {
  care: "Treatment and consultations",
  airfare: "Return fare per person",
  stay: "Accommodation per night for everyone",
  meals: "Meals per person per day",
  local: "Local travel, visas and other fees",
};

export function makePlan(input: Record<string, unknown>) {
  const days = Number(input.days), people = Number(input.people);
  if (!Number.isInteger(days) || days < 1 || days > 90 ||
      !Number.isInteger(people) || people < 1 || people > 20)
    throw Error("Choose 1–90 days and 1–20 travellers.");
  const start = String(input.start);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !Number.isFinite(Date.parse(start)) ||
      new Date(start).toISOString().slice(0,10)!==start) throw Error("Choose a valid start date.");
  const currency = String(input.currency).toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) throw Error("Enter a three-letter currency code.");
  const city = String(input.city || "").trim().slice(0,70);
  if (!city) throw Error("Enter the destination city.");
  const entries = Object.keys(costs) as (keyof typeof costs)[];
  const missing:string[] = [];
  const amounts = {} as Record<keyof typeof costs,number|null>;
  for (const key of entries) {
    const value = String(input[key] ?? "").trim();
    if (!value) { missing.push(costs[key]); amounts[key]=null; continue; }
    if (!/^\d{1,9}(\.\d{1,2})?$/.test(value)) throw Error("Use positive amounts with up to two decimal places.");
    amounts[key]=Number(value);
  }
  const factors = {care:1,airfare:people,stay:days-1,meals:people*days,local:1};
  const total = entries.reduce((sum,k)=>sum+Math.round((amounts[k]||0)*100)*factors[k],0)/100;
  const schedule = Array.from({length:days},(_,i)=>({
    date:new Date(Date.parse(start)+86400000*i).toISOString().slice(0,10),
    activity: String(input["day"+i] || "").trim().slice(0,180) ||
      (days===1 ? "Confirm local transfers and appointments" :
      i===0 ? "Arrival, pickup and check-in" : i===days-1 ? "Check out and depart if cleared by your care team" :
      i===1 ? "Confirm hospital appointments and documents" : i===days-2 ? "Review follow-up arrangements and travel clearance" :
      "Flexible day for confirmed visits or rest"),
  }));
  return {city,start,days,people,currency,...amounts,total,missing,schedule};
}

export function planningIntent(message:string) {
  if (/\b(action history|my actions|my reminders|my saved plans|what have you done)\b/i.test(message)) return "history";
  if (/\b(remember|forget my preferences|my preferences|save my preferences)\b/i.test(message)) return "preferences";
  if (/\b(remind me|set (?:a )?reminder|schedule (?:a )?reminder)\b/i.test(message)) return "reminder";
  if (/\b(reschedule|postpone|move (?:my |the )?(?:appointment|consultation)|change (?:my )?appointment)\b/i.test(message)) return "reschedule";
  if (/\b(missing|needed|required|still need|checklist|check my)\b/i.test(message) && /\b(documents?|reports?|files?|paperwork)\b/i.test(message)) return "documents";
  if (/\b(shortlist\w*|recommend\w*|best match|suits me)\b/i.test(message) && /hospital|shortlist/i.test(message)) return "recommend";
  if (/\b(itinerary|plan (?:a |my )?(?:medical )?trip|arrange everything|travel plan|trip (?:costs?|budget|expenditure|expenses)|total (?:trip|travel)|budget planner)\b/i.test(message)) return "plan";
  if (/\b(pick[ -]?up|airport transfer|interpreter|interpretation|book a service|book transport|partner services|book a ride)\b/i.test(message)) return "service";
}
