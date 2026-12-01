import test from 'node:test';
import assert from 'node:assert/strict';
import {readTripConditions,saveTripConditions} from './tripConditions.js';
const memory=()=>{const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)}};
const trip={trip_id:'t1',budget:2000000,members:[{user_id:'host'},{user_id:'guest'}]};
const conditions={companion:'가족',transport:'렌트카',budget:'100만원-200만원',tempo:'여유'};
test('host survey transport and pace survive reload and do not leak between trips or accounts',()=>{
 const storage=memory();saveTripConditions(storage,'host','t1',conditions);
 assert.deepEqual(readTripConditions(storage,'host',trip),conditions);
 assert.equal(readTripConditions(storage,'guest',trip).transport,'대중교통');
 assert.equal(readTripConditions(storage,'host',{...trip,trip_id:'t2'}).tempo,'적당히');
 assert.equal(readTripConditions(storage,'host',{...trip,budget:400000}).budget,'50만원 이하');
});
test('no stored survey falls back to the actual server budget and solo membership',()=>{
 const result=readTripConditions(memory(),'host',{...trip,budget:400000,members:[{user_id:'host'}]});
 assert.equal(result.companion,'혼자');assert.equal(result.budget,'50만원 이하');
});
test('a failed conditions write is not reported as persisted',()=>{
 assert.throws(()=>saveTripConditions({setItem(){throw new Error('quota')}},'host','t1',conditions));
});
