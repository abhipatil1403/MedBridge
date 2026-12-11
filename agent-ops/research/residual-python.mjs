import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { existsSync } from 'node:fs';
import { delimiter, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';

export async function startPythonBaseline(engine) {
  if(!['milp','z3'].includes(engine))throw Error('Unknown Python baseline');
  const local=resolve(import.meta.dirname,'../../.tmp/residual-python');
  const env={...process.env,PYTHONDONTWRITEBYTECODE:'1',PYTHONUTF8:'1',PYTHONIOENCODING:'utf-8'};
  if(existsSync(local))env.PYTHONPATH=[local,env.PYTHONPATH].filter(Boolean).join(delimiter);
  const child=spawn(process.env.RESIDUAL_PYTHON||'python',['-u','-B',resolve(import.meta.dirname,`residual-${engine}.py`)],
    {env,stdio:['pipe','pipe','pipe'],windowsHide:true});
  const pending=[];let stderr='',dead=false;
  child.stderr.on('data',b=>{stderr=(stderr+b).slice(-4000);});
  const fail=error=>{dead=true;while(pending.length)pending.shift().reject(error);};
  child.on('error',fail);
  child.on('exit',code=>{fail(Error(`Python ${engine} exited (${code}): ${stderr}`));});
  const lines=createInterface({input:child.stdout});
  const next=()=>new Promise((resolve,reject)=>pending.push({resolve,reject}));
  lines.on('line',line=>{
    const item=pending.shift();if(!item)return fail(Error('Unexpected baseline output'));
    try{const result=JSON.parse(line);if(result.error)item.reject(Error(result.error));else item.resolve(result);}
    catch(error){item.reject(error);}
  });
  const ready=await next();
  return {ready,async run(workflow,strategy) {
    if(dead)throw Error('Python worker is unavailable');
    const start=performance.now(),reply=next();
    child.stdin.write(JSON.stringify(engine==='z3'?{workflow,strategy}:workflow)+'\n');
    const timer=setTimeout(()=>{child.kill();},60_000);
    try{const result=await reply;result.wireLatencyMs=performance.now()-start;return result;}
    finally{clearTimeout(timer);}
  },close(){child.stdin.end();lines.close();child.kill();}};
}
