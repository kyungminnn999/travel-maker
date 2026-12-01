import test from 'node:test';
import assert from 'node:assert/strict';
import { preferenceProgress, generationReadiness } from './generationReadiness.js';

export const completeProfile = {profile_data:{answers:[
 {question_key:'Q_DESTINATION',selected_option_keys:['CITY']},
 {question_key:'Q_PLACE',selected_option_keys:['LANDMARK']},
 {question_key:'Q_TIME',selected_option_keys:['NIGHT_VIEW']},
 {question_key:'Q_FOOD',selected_option_keys:['LOCAL_FOOD']},
 {question_key:'Q_EVENING',selected_option_keys:['LOCAL_RESTAURANT']},
 {question_key:'Q_ACCOMMODATION',selected_option_keys:['HOTEL_RESORT']},
 {question_key:'Q_EXPERIENCE',selected_option_keys:['LOCAL_FESTIVAL']},
 {question_key:'Q_FREE_TIME',selected_option_keys:['ALLEY_WALK']},
 {question_key:'Q_RELAXATION',selected_option_keys:['HOT_SPRING_SPA']},
]}};
const ready = {userId:'me',trip:{members:[{user_id:'me',has_preference:true}]},profile:completeProfile,invitations:[]};

test('empty, lodging-only and partial profiles return the first unanswered quiz step',()=>{
 assert.equal(preferenceProgress(null).complete,false);
 assert.equal(preferenceProgress({profile_data:{answers:[]}}).complete,false);
 assert.equal(preferenceProgress({profile_data:{answers:[completeProfile.profile_data.answers[5]]}}).complete,false);
 const partial={profile_data:{answers:completeProfile.profile_data.answers.filter(a=>a.question_key!=='Q_FOOD')}};
 assert.equal(preferenceProgress(partial).firstMissingStep,3);
 assert.equal(preferenceProgress(completeProfile).complete,true);
});
test('complete legacy Korean answers restore, malformed choices never become ready',()=>{
 const labels=['도심','랜드마크','야경','로컬 음식','로컬 식당','호텔·리조트','지역 축제','골목 산책','온천·스파'];
 const old={profile_data:{answers:labels.map((label,i)=>({question_key:'q'+(i+1),selected_option_keys:[label]}))}};
 assert.equal(preferenceProgress(old).complete,true);
 assert.equal(preferenceProgress({profile_data:{answers:[{question_key:'Q_FOOD',selected_option_keys:'LOCAL_FOOD'}]}}).complete,false);
});
test('one ready companion cannot bypass an unfinished member or pending invitation',()=>{
 assert.equal(generationReadiness(ready).ready,true);
 assert.equal(generationReadiness({...ready,trip:{members:[...ready.trip.members,{user_id:'friend',has_preference:false}]}}).ready,false);
 assert.equal(generationReadiness({...ready,invitations:[{status:'PENDING'}]}).ready,false);
 assert.equal(generationReadiness({...ready,profile:null}).code,'PREFERENCE_REQUIRED');
 assert.equal(generationReadiness({...ready,userId:'removed-user'}).ready,false);
 assert.equal(generationReadiness({...ready,trip:{members:[{user_id:'me',has_preference:'false'}]}}).ready,false);
});

test('unknown saved option keys cannot be hidden by a valid choice in the same answer',()=>{
 const bad=structuredClone(completeProfile);bad.profile_data.answers[0].selected_option_keys.push('INVALID');
 const progress=preferenceProgress(bad);
 assert.equal(progress.complete,false);assert.equal(progress.firstMissingStep,0);assert.deepEqual(progress.selections[0],[3]);
});
test('backend-supported legacy scenic-train answers are accepted for repair and generation',()=>{
 const legacy=structuredClone(completeProfile);legacy.profile_data.answers[2]={question_key:'q3',selected_option_keys:['풍경열차탐방']};
 assert.equal(preferenceProgress(legacy).complete,true);assert.deepEqual(preferenceProgress(legacy).selections[2],[2]);
});
test('automatic generation ownership is identified separately from profile readiness',()=>{
 assert.equal(generationReadiness({...ready,trip:{members:[{user_id:'me',has_preference:true,role:'OWNER'}]}}).isOwner,true);
 const member=generationReadiness({...ready,trip:{members:[{user_id:'me',has_preference:true,role:'MEMBER'},{user_id:'host',has_preference:true,role:'OWNER'}]}});
 assert.equal(member.ready,true);assert.equal(member.isOwner,false);
});
