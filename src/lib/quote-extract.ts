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
