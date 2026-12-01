import test from 'node:test';
import assert from 'node:assert/strict';
import { resolvePlaceImage } from './itineraryAdapter.js';
import { normalizeTrip } from '../features/main/model/trip.js';

test('old local quiz PNG paths upgrade to actual photos without replacing server or uploaded images', () => {
  assert.equal(resolvePlaceImage({ image_url: '/assets/quiz-cafe.png' }), '/assets/photos/cafe.webp');
  assert.equal(resolvePlaceImage({ image_url: '/travel/assets/quiz-beach.png' }), '/assets/photos/beach.webp');
  const remote = 'https://example.com/assets/quiz-cafe.png';
  assert.equal(resolvePlaceImage({ image_url: remote }), remote);
  const upload = 'data:image/jpeg;base64,anRlc3Q=';
  assert.equal(resolvePlaceImage({ image_url: upload }), upload);
});

test('real server places without photos receive a local photograph while keeping IDs and coordinates', () => {
  const result = normalizeTrip({source:'remote',user:{id:'u1'},trip:{trip_id:'t1',destination:'도쿄',start_date:'2026-12-02',end_date:'2026-12-02',members:[{user_id:'u1',nickname:'나'}]},itinerary:{itinerary_id:'i1',days:[{day_id:'d1',date:'2026-12-02',items:[{item_id:'item1',title:'커피 한 잔',start_time:'10:00',end_time:'11:00',place:{id:'place1',name:'카페',lat:35.7,lng:139.7,image_url:null}}]}]}});
  const item=result.days[0].activities[0];
  assert.equal(item.image, '/assets/photos/cafe.webp');
  assert.equal(item.placeId, 'place1');
  assert.deepEqual(item.location, {lat:35.7,lng:139.7});
});
