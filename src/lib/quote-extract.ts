export function quoteFields(text:string){
 const lines=text.split(/\r?\n/).map(l=>l.trim()).filter(Boolean);
 const total=lines.find(l=>/^(?:grand total|total(?: cost| amount)?|estimated total|package cost)\b/i.test(l));
 return {
  total:total||"",
  includes:lines.filter(l=>/^(?:included|includes?|inclusions?)\b/i.test(l)).join("\n"),
  excludes:lines.filter(l=>/^(?:not included|excluded|excludes?|exclusions?|extra charges?)\b/i.test(l)).join("\n"),
  validity:lines.find(l=>/^(?:valid until|valid till|validity|expiry)\b/i.test(l))||""
 };
}

const currencySymbols:Record<string,string>={"$":"USD","₹":"INR","£":"GBP","€":"EUR"};
export function parseQuoteAmount(line:string):{currency:string;amount:number}|null{
 const source=String(line||"").trim();
 if(!source)return null;
 const iso=source.match(/\b(USD|INR|EUR|GBP|AED|SAR|CAD|AUD|SGD|KES|NGN)\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)\b/i)
  || source.match(/\b([0-9][0-9,]*(?:\.[0-9]{1,2})?)\s*(USD|INR|EUR|GBP|AED|SAR|CAD|AUD|SGD|KES|NGN)\b/i);
 if(iso){
  const currency=/^[A-Z]{3}$/i.test(iso[1])?iso[1].toUpperCase():iso[2].toUpperCase();
  const raw=/^[A-Z]{3}$/i.test(iso[1])?iso[2]:iso[1];
  const amount=Number(raw.replace(/,/g,""));
  return Number.isFinite(amount)&&amount>=0?{currency,amount}:null;
 }
 const sym=source.match(/([$₹£€])\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)/);
 if(sym){
  const currency=currencySymbols[sym[1]];
  const amount=Number(sym[2].replace(/,/g,""));
  return currency&&Number.isFinite(amount)&&amount>=0?{currency,amount}:null;
 }
 return null;
}

export function quoteSummary(text:string){
 const fields=quoteFields(text);
 const lines=text.split(/\r?\n/).map(l=>l.trim()).filter(Boolean);
 const deposit=lines.find(l=>/^(?:deposit|advance|booking amount|down payment)\b/i.test(l))||"";
 const stay=lines.find(l=>/\b(?:hospital stay|length of stay|estimated stay|ward days)\b/i.test(l))||"";
 return {
  ...fields,
  deposit,
  stay,
  parsedTotal:parseQuoteAmount(fields.total),
  parsedDeposit:parseQuoteAmount(deposit),
 };
}
