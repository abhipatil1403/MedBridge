import fs from "node:fs";
const root="agent-ops/public/";
const ui=["app.js","index.html"].map(f=>fs.readFileSync(root+f,"utf8")).join("\n");
const read=f=>JSON.parse(fs.readFileSync(f,"utf8"));
const labels=read("output/ui-static.json");
let remaining=0;
for(const file of fs.readdirSync("public/locales").filter(f=>/^[a-z]{2}\.json$/.test(f)&&f!=="en.json")){
 const dict={...read("public/locales/supplement/"+file),...read("public/locales/"+file)};
 const subset=Object.fromEntries(Object.entries(dict).filter(([k])=>ui.includes(k)));
 fs.writeFileSync(root+"assets/ui-"+file,JSON.stringify(subset,null,2)+"\n");
 const missing=labels.filter(k=>!dict[k]||(dict[k]===k&&/[a-z]{2,} [a-z]{2,}/i.test(k))).length;
 remaining+=missing;
 console.log(file, Object.keys(subset).length,"operations labels,",missing,"missing or unchanged across site");
}
console.log(remaining,"untranslated entries");
if(remaining&&process.argv.includes("--strict"))process.exitCode=1;
