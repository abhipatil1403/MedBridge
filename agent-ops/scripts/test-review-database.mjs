// Creates and destroys only a uniquely named local database. Never reads .env.
import {spawnSync,spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import {resolve,join} from 'node:path';
import {mkdirSync,existsSync,readFileSync} from 'node:fs';
const root=resolve(import.meta.dirname,'../..');
const bin=process.env.REVIEW_TEST_PG_BIN || '';
const cluster=join(root,'.tmp','review-renewal-pg');
const serverLog=join(root,'.tmp','review-renewal-postgres.log');
const database='medbridge_review_test_'+process.pid;
const port=process.env.REVIEW_TEST_PG_PORT || '55439', host='127.0.0.1', user='medbridge_test';
if(!/^\d{4,5}$/.test(port) || Number(port)>65535)throw Error('Invalid local PostgreSQL test port');
function run(name,args,{allowFailure=false}={}) {
 const r=spawnSync(bin?join(bin,name+(process.platform==='win32'?'.exe':'')):name,args,{cwd:root,encoding:'utf8',stdio:name==='pg_ctl'?'ignore':'pipe',timeout:120000,maxBuffer:4*1024*1024});
 if(r.error || r.status!==0){if(allowFailure)return false;throw Error(name+': '+(r.error?.message || r.stderr || r.stdout || 'Process failed; check .tmp/review-renewal-postgres.log').slice(-5000));}
 return r.stdout ?? '';
}
mkdirSync(resolve(root,'.tmp'),{recursive:true});
let started=false,created=false;
try {
 if(!existsSync(join(cluster,'PG_VERSION')))run('initdb',['-D',cluster,'-U',user,'-A','trust','--no-locale','-E','UTF8']);
 if(run('pg_ctl',['-D',cluster,'status'],{allowFailure:true})!==false)throw Error('The local test cluster is already running. Stop that test run before continuing.');
 // Ubuntu packages can default Unix sockets to /var/run/postgresql, which a
 // GitHub runner cannot write. All clients already use loopback TCP; disable
 // Unix sockets explicitly on every platform rather than relying on defaults.
 started=true;
 run('pg_ctl',['-D',cluster,'-l',serverLog,'-o',`-h ${host} -p ${port} -c unix_socket_directories= -c fsync=off -c synchronous_commit=off`,'-w','start']);
 const connection=['-h',host,'-p',port,'-U',user];
 run('createdb',[...connection,'-T','template0',database]);created=true;
 const migrations=['202612060004_agent_operations.sql','202612060005_agent_review_versions.sql','202612060006_agent_source_budget.sql','202612060007_agent_evidence_versions.sql','202612100001_dependency_aware_review_renewal.sql'];
 const files=[join(root,'agent-ops/test/review-schema-fixture.sql'),...migrations.map(f=>join(root,'supabase/migrations',f)),join(root,'supabase/migrations/202612110001_agent_free_runtime.sql'),join(root,'agent-ops/test/review-database.sql'),join(root,'agent-ops/test/review-other-actions.sql'),join(root,'agent-ops/test/free-runtime.sql'),join(root,'agent-ops/test/provider-schema.sql'),join(root,'supabase/migrations/202612190001_provider_pipeline.sql'),join(root,'agent-ops/test/provider-pipeline.sql')];
 for(const file of files){run('psql',[...connection,'-d',database,'-X','-v','ON_ERROR_STOP=1','-f',file]);console.log('PASS '+file.split(/[\\/]/).at(-1));}
 run('psql',[...connection,'-d',database,'-X','-v','ON_ERROR_STOP=1','-f',join(root,'agent-ops/test/review-race-setup.sql')]);
 const writer=spawn(bin?join(bin,'psql'+(process.platform==='win32'?'.exe':'')):'psql',[...connection,'-d',database,'-X','-v','ON_ERROR_STOP=1','-c',"begin; update quotes set total_amount_usd=200 where case_id='00000000-0000-4000-8000-000000000010'; select pg_advisory_xact_lock(174921,2); select pg_sleep(2); commit;"],{stdio:'ignore'});
 const writerDone=new Promise(resolve=>{writer.once('error',()=>resolve(-1));writer.once('exit',resolve);});
 let barrier=false;
 for(let i=0;i<40;i++){
  const ready=run('psql',[...connection,'-d',database,'-X','-tAc',"select exists(select from pg_locks where locktype='advisory' and classid=174921 and objid=2 and granted)"]);
  if(ready.trim()==='t'){barrier=true;break;}await delay(25);
 }
 if(!barrier){await writerDone;throw Error('Concurrency test did not reach the writer barrier');}
 let rejected=false;
 try{run('psql',[...connection,'-d',database,'-X','-v','ON_ERROR_STOP=1','-c',"select mb_agent_portal_effect(id,lease_token,payload) from agent_ops_actions where id='00000000-0000-4000-8000-000000000012'"]);}
 catch(error){if(/Review evidence changed/.test(error.message))rejected=true;else throw error;}
 if(await writerDone!==0 || !rejected)throw Error('Concurrent evidence change was not safely rejected');
 const count=run('psql',[...connection,'-d',database,'-X','-tAc',"select count(*) from agent_ops_effects where action_id='00000000-0000-4000-8000-000000000012'"]);
 if(count.trim()!=='0')throw Error('Concurrent stale effect committed');
 console.log('PASS concurrent source writer versus portal effect (two PostgreSQL connections)');
 console.log('Database regression checks passed; no live database or external delivery used.');
} catch(error){
 console.error(error.message);
 if(existsSync(serverLog))console.error('Disposable PostgreSQL log (tail):\n'+readFileSync(serverLog,'utf8').slice(-8000));
 process.exitCode=1;
}
finally {
 if(created)run('dropdb',['-h',host,'-p',port,'-U',user,database],{allowFailure:true});
 if(started)run('pg_ctl',['-D',cluster,'-m','fast','-w','stop'],{allowFailure:true});
}
