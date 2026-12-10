import {scenario} from '../research/scenarios.mjs';
import {reviewRenewal} from '../src/review-renewal.mjs';
for(const mutation of ['irrelevant','amount','revoked','budget']){
 console.log('\nSynthetic change: '+mutation);
 console.table(reviewRenewal(scenario('care',mutation).current,{now:1000}).map(({id,state,regenerate,reasons})=>({id,state,regenerate,reason:reasons.join('; ')})));
}
console.log('\nDemonstration only: no database, patient data, model calls or external delivery.');
