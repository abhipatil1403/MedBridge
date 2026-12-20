// Run against a disposable test project using short-lived cookies from separate test accounts.
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {pathToFileURL} from "node:url";

export async function checkInbox(env=process.env){
 if(env.MB_TEST_PROJECT!=="disposable") throw Error("Use a disposable staging database and set MB_TEST_PROJECT=disposable");
 const origin=new URL(env.MB_TEST_ORIGIN);
 if(origin.username||origin.password||origin.origin!==env.MB_TEST_ORIGIN||
    (origin.protocol!=="https:"&&!["localhost","127.0.0.1"].includes(origin.hostname))) throw Error("Use the staging HTTPS origin without a path");
 for(const key of ["PATIENT","OTHER","COORDINATOR","CASE_ID","COORDINATOR_ID"]){
   if(!env["MB_TEST_"+key])throw Error("Missing MB_TEST_"+key);
 }
 assert.equal(new Set([env.MB_TEST_PATIENT,env.MB_TEST_OTHER,env.MB_TEST_COORDINATOR]).size,3,"Three different sessions are required");
 const request=async(role,body)=>{
   const headers={Origin:origin.origin,"Content-Type":"application/json"};
   if(role)headers.Cookie=env["MB_TEST_"+role];
   return fetch(origin.origin+(body?"/api/tasks":"/workspace/inbox?state=open"),{
     headers,redirect:"error",method:body?"POST":"GET",body:body?JSON.stringify(body):undefined
   });
 };
 const canSee=async(role,marker)=>{
   const page=await request(role);
   assert.equal(page.status,200,"Check login for "+role);
   return (await page.text()).includes(marker);
 };
 const marker="QA-"+randomUUID();
 const payload={action:"create",kind:"travel change",receiver:env.MB_TEST_COORDINATOR_ID,source:env.MB_TEST_CASE_ID,body:marker};
 assert.equal((await request(null,payload)).status,403);
 assert.equal((await request("OTHER",payload)).status,400);
 const sent=await request("PATIENT",payload);
 assert.equal(sent.status,200,"Use a clean case assigned to the specified coordinator");
 const {id}=await sent.json();
 assert.ok(id);
 try{
   assert.ok(await canSee("PATIENT",marker));
   assert.ok(await canSee("COORDINATOR",marker));
   assert.equal(await canSee("OTHER",marker),false);
   const answer={action:"answer",id,body:"QA response"};
   assert.equal((await request("OTHER",answer)).status,400);
   assert.equal((await request("COORDINATOR",answer)).status,200);
   assert.equal((await request("PATIENT",{action:"close",id})).status,200);
   assert.equal(await canSee("PATIENT",marker),false);
   console.log("PASS · patient, unrelated account, coordinator and anonymous access");
 }catch(err){
   await request("PATIENT",{id,action:"withdraw"}).catch(()=>{});
   throw err;
 }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await checkInbox();
