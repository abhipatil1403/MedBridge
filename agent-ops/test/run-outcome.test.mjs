import {test} from 'node:test';
import assert from 'node:assert/strict';
import {runOutcome} from '../src/run-outcome.mjs';
import {normalizeProviders} from '../../scripts/discover-providers.mjs';
test('empty outreach and content runs explain missing inputs rather than claim output',()=>{
 assert.match(runOutcome({agent_id:'outreach',status:'succeeded',summary:{campaigns:0,drafted:0}}).message,/No active campaigns/);
 assert.match(runOutcome({agent_id:'content',status:'succeeded',summary:{briefs:0}}).message,/No queued content briefs/);
 assert.match(runOutcome({agent_id:'research',status:'succeeded',summary:{source_failures:2}}).message,/2 source attempts failed/);
});
test('map discovery retains provenance, deduplicates IDs and does not invent individual doctors or diseases',()=>{
 const e={id:1,type:'node',lat:10,lon:20,tags:{name:'Example practice',amenity:'doctors',website:'javascript:bad'}};
 const rows=normalizeProviders([e,e,{id:2,type:'node',tags:{}}],'Pune','2026-12-19');
 assert.equal(rows.length,1);assert.equal(rows[0].kind,'doctor_practice');assert.equal(rows[0].website,null);
 assert.deepEqual(rows[0].verified_diseases,[]);assert.equal(rows[0].review_status,'pending');assert.match(rows[0].source_url,/node\/1$/);
});
