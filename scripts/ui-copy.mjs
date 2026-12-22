import fs from 'node:fs';
import ts from 'typescript';
const known=new Set(JSON.parse(fs.readFileSync('src/data/interface-strings.json','utf8')));
const entries=new Map(), feedback=[];
const norm=s=>s.replace(/\s+/g,' ').trim();
function record(raw,priority,file){
 const s=norm(raw);
 if(!/[A-Za-z]{2,}/.test(s)||s.length>600||/https?:|www\.|@|[{}\\]|(?:[a-zA-Z0-9_-]{30})|^[\W\d]*[A-Z]{2,4}$|^[./]|^\w+_\w+|#\w{6}|(?:\d[ -]?){7}/.test(s))return;
 const old=entries.get(s);
 entries.set(s,{priority:Math.min(priority,old?.priority??9),count:(old?.count||0)+1,file});
}
for(const f of fs.readdirSync('src',{recursive:true,encoding:'utf8'})){
 if(!/\.tsx?$/.test(f)||/fixture|example|dummy|seed|\.test\.|sample|mock|stories/i.test(f))continue;
 const path='src/'+f.replaceAll('\\','/'),s=fs.readFileSync(path,'utf8');
 const root=ts.createSourceFile(path,s,ts.ScriptTarget.Latest,true);
 function visit(n){
  if(ts.isJsxText(n)&&!['script','style','pre','code'].includes(n.parent.openingElement?.tagName.getText(root)))
    record(n.text,2,path);
  if(ts.isJsxElement(n)){
   const open=n.openingElement.getText(root);
   if(/role="(alert|status)"|^<FeedbackMessage/.test(open))feedback.push([path,open.slice(0,25),norm(s.slice(n.openingElement.end,n.closingElement.pos)).slice(0,60)]);
  }
  if(ts.isStringLiteralLike(n)){
    const p=n.parent;
    if(ts.isJsxAttribute(p)&&p.name.getText()==='value'&&p.parent.parent.tagName?.getText()==='UiCopy')record(n.text,2,path);
    if(ts.isJsxAttribute(p)&&['title','placeholder','aria-label','alt','label','description','subtitle','text'].includes(p.name.getText()))record(n.text,2,path);
    if(ts.isJsxExpression(p)&&ts.isJsxElement(p.parent))record(n.text,2,path);
    if(ts.isPropertyAssignment(p)&&['error','message','title','body','description','label','subtitle','placeholder','hint','notice'].includes(p.name.getText())&&/ |^[A-Z]/.test(n.text))record(n.text,1,path);
    if((ts.isCallExpression(p)||ts.isNewExpression(p))&&/^(?:Error|fail|notify|setError|setMessage|setNotice|setSuccess|setFeedback|setStatus|say|alert|confirm|uiLabel|t|window.confirm)$/.test(p.expression.getText())&&p.arguments[0]===n)record(n.text,0,path);
    if(ts.isConditionalExpression(p)&&/^[A-Z][a-z]/.test(n.text)&&/\.tsx$/.test(f)&&!/[<>]/.test(n.text))record(n.text,2,path);
  }
  ts.forEachChild(n,visit);
 }
 visit(root);
}
for(const f of fs.readdirSync('supabase/migrations').filter(s=>s.endsWith('.sql'))){
 const sql=fs.readFileSync('supabase/migrations/'+f,'utf8');
 for(const m of sql.matchAll(/raise exception '([^'\n%]+)'/gi))record(m[1],1,f);
 for(const m of sql.matchAll(/insert into (?:public\.)?notifications\b[^;]*;/gi))
   for(const v of m[0].matchAll(/'([A-Z][a-z][^'\n]{3,})'/g))record(v[1],1,f);
}
const app=fs.readFileSync('agent-ops/public/app.js','utf8');
for(const m of app.matchAll(/>([A-Z][^<>$\n]{1,140})<|(?:toast|Error)\("([^"]+)"|(?:aria-label|placeholder)="([^"$]+)"/g))record(m[1]||m[2]||m[3],2,'agent-ops');
const list=[...entries].filter(([s])=>!known.has(s)).sort((a,b)=>a[1].priority-b[1].priority||b[1].count-a[1].count).map(([s])=>s);
fs.mkdirSync('output',{recursive:true});
fs.writeFileSync('output/ui-static.json',JSON.stringify(list,null,2));
fs.writeFileSync('output/ui-feedback.txt',feedback.map(([path,tag,msg])=>[path.split('/').at(-1),tag,msg].join(' ')).join('\n'));
console.log({known:known.size,total:entries.size,remaining:list.length,characters:list.join('').length,feedback:feedback.length});
