/** Derived country/currency metadata from mledoze/countries (ODbL-1.0). FX rates are fetched separately. */
import fs from "node:fs";
import countries from "world-countries";
const representative={USD:"United States",AED:"United Arab Emirates",SAR:"Saudi Arabia",GBP:"United Kingdom",EUR:"European Union",INR:"India",BDT:"Bangladesh",KES:"Kenya",NGN:"Nigeria",RUB:"Russia",SGD:"Singapore"};
const countryCurrencies={},currencies=new Map();
for(const c of countries){const entries=Object.entries(c.currencies||{});if(entries[0])countryCurrencies[c.cca2]=entries[0][0];for(const [code,info] of entries){if(!currencies.has(code))currencies.set(code,{code,symbol:info.symbol||code,label:code+" ("+(info.symbol||code)+")",country:representative[code]||c.name.common,countryCode:c.cca2,flag:"/images/flags/"+code.toLowerCase()+".webp"});}}
fs.writeFileSync("src/data/region-currencies.json",JSON.stringify({countries:countries.map(c=>({code:c.cca2,name:c.name.common})),countryCurrencies,currencies:[...currencies.values()].sort((a,b)=>a.code.localeCompare(b.code))},null,2)+"\n");
fs.copyFileSync("node_modules/world-countries/LICENSE","src/data/region-currencies.LICENSE");
console.log(`Regional metadata: ${Object.keys(countryCurrencies).length} country mappings and ${currencies.size} currencies.`);
