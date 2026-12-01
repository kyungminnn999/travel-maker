import test from 'node:test';
import assert from 'node:assert/strict';
import { createItineraryGenerationClient } from './itineraryGeneration.js';
const profile={profile_data:{answers:[['Q_DESTINATION','CITY'],['Q_PLACE','LANDMARK'],['Q_TIME','NIGHT_VIEW'],['Q_FOOD','LOCAL_FOOD'],['Q_EVENING','LOCAL_RESTAURANT'],['Q_ACCOMMODATION','HOTEL_RESORT'],['Q_EXPERIENCE','LOCAL_FESTIVAL'],['Q_FREE_TIME','ALLEY_WALK'],['Q_RELAXATION','HOT_SPRING_SPA']].map(([question_key,key])=>({question_key,selected_option_keys:[key]}))}};
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};};
function setup(overrides={}){
 const writes=[];
 const api={getTripDetail:async()=>({members:[{user_id:'me',has_preference:true}]}),getMyPreferenceProfile:async()=>profile,getSentInvitations:async()=>[],createGenerationJob:async(id,payload)=>{writes.push({id,payload});return {job_id:'j1',status:'PENDING'};},getGenerationJobs:async()=>[],getGenerationJob:async()=>({status:'COMPLETED',itinerary_id:'i1'}),getItineraryDetail:async()=>({itinerary_id:'i1'}),...overrides};
 return {client:createItineraryGenerationClient(api),writes};
}
test('fresh missing preferences and unfinished companions produce zero generation writes',async()=>{
 for(const overrides of [{getMyPreferenceProfile:async()=>null},{getTripDetail:async()=>({members:[{user_id:'me',has_preference:true},{user_id:'friend',has_preference:false}]})},{getSentInvitations:async()=>[{status:'PENDING'}]}]){
  const {client,writes}=setup(overrides);
  await assert.rejects(client.startAndPollItineraryGeneration('t1',{}, {userId:'me'}));assert.equal(writes.length,0);
 }
});
test('rapid duplicate starts create one job and solo conditions reflect actual members',async()=>{
 const gate=deferred();const {client,writes}=setup({getMyPreferenceProfile:()=>gate.promise});
 const first=client.startAndPollItineraryGeneration('t1',{conditions:{companion:'친구',tempo:'여유'}},{userId:'me'});
 const second=client.startAndPollItineraryGeneration('t1',{}, {userId:'me'});gate.resolve(profile);
 assert.deepEqual(await first,{itinerary_id:'i1'});await second;
 assert.equal(writes.length,1);assert.equal(writes[0].payload.conditions.companion,'혼자');assert.equal(writes[0].payload.conditions.tempo,'여유');
});
test('cancelling during prerequisite reads cannot start a generation job',async()=>{
 const gate=deferred(),controller=new AbortController();const {client,writes}=setup({getMyPreferenceProfile:()=>gate.promise});
 const pending=client.startAndPollItineraryGeneration('t1',{}, {userId:'me',signal:controller.signal});controller.abort();gate.resolve(profile);
 await assert.rejects(pending,{name:'AbortError'});assert.equal(writes.length,0);
});
test('completed is reported only after the itinerary detail is available',async()=>{
 const gate=deferred(),states=[];const {client}=setup({getItineraryDetail:()=>gate.promise});
 const pending=client.pollGenerationJobUntilComplete('t1','j1',{onStatusChange:s=>states.push(s.status)});
 await new Promise(resolve=>setImmediate(resolve));assert.equal(states.includes('COMPLETED'),false);
 gate.resolve({itinerary_id:'i1'});await pending;assert.equal(states.at(-1),'COMPLETED');
});
test('a new session does not reuse a cancelled prerequisite request for the same trip',async()=>{
 const gate=deferred(),controller=new AbortController();let reads=0;
 const {client,writes}=setup({getMyPreferenceProfile:()=>++reads===1?gate.promise:Promise.resolve(profile)});
 const first=client.startAndPollItineraryGeneration('t1',{}, {userId:'me',signal:controller.signal});
 const rejected=assert.rejects(first,{name:'AbortError'});controller.abort();
 const second=client.startAndPollItineraryGeneration('t1',{}, {userId:'me'});
 gate.resolve(profile);await rejected;
 assert.deepEqual(await second,{itinerary_id:'i1'});assert.equal(writes.length,1);
});
test('failed schema responses stay failed without a new POST and keep diagnostics out of UI text',async()=>{
 const raw='10 validation errors for ItineraryResponse: alternate 일정에는 picked_by 가 필요합니다.';
 const {client,writes}=setup({getGenerationJob:async()=>({status:'FAILED',error_code:'GENERATION_FAILED',error_message:raw})});
 await assert.rejects(client.startAndPollItineraryGeneration('t1',{}, {userId:'me'}),error=>{assert.equal(error.code,'GENERATION_FAILED');assert.equal(error.message.includes('picked_by'),false);assert.equal(error.details.serverMessage,raw);return true;});
 assert.equal(writes.length,1);
});
