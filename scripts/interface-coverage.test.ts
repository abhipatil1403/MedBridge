import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync,readdirSync} from "node:fs";
import {languages} from "../src/lib/languages";

test("static JSX translation calls and dispatch labels are in every local pack",()=>{
  const keys=new Set<string>(JSON.parse(readFileSync("src/data/interface-strings.json","utf8")));
  const missing=new Set<string>();
  for(const file of readdirSync("src",{recursive:true,encoding:"utf8"})){
    if(!file.endsWith(".tsx"))continue;
    const source=readFileSync("src/"+file,"utf8");
    for(const match of source.matchAll(/(?:\bt\(|TranslatedText text=)"([^"]+)"/g)){
      if(!keys.has(match[1]))missing.add(file+" "+match[1]);
    }
  }
  for(const key of ["Offer shift","Cancel shift","Confirm receipt","Record external payment","Dispute payment","Payment due","Awaiting receipt","Receipt confirmed","No matching shift","Payment reference","Invalid or expired pickup code."]){
    if(!keys.has(key))missing.add(key);
  }
  assert.deepEqual([...missing],[]);
  for(const {code} of languages.filter(l=>l.code!=="en")){
    const data=JSON.parse(readFileSync("public/locales/"+code+".json","utf8"));
    assert.deepEqual(Object.keys(data).sort(),[...keys].sort(),code);
    for(const key of keys)assert.ok(data[key].trim(),code+" "+key);
  }
});
