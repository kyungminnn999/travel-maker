import test from "node:test";
import assert from "node:assert/strict";
import { normalizeTrip } from "./trip.js";
import { createMainState, tripReducer } from "./tripReducer.js";
import { createRemoteTripRepository } from "../data/remoteTrip.js";

const raw = () => ({ itinerary_id: "it", days: [{ day_id: "d", date: "2026-12-02", items: [
  { item_id: "lunch", title: "점심", start_time: "12:00", end_time: "13:00" },
  { item_id: "split", title: "각자의 오후", mode: "separate", start_time: "14:00", end_time: "15:30", estimated_cost: 3000,
    separate: [
      { title: "카페", participant_ids: ["a"], start_time: "11:00", estimated_cost: 500, place: { id: "cafe", latitude: 35.7, longitude: 139.7 } },
      { title: "공원", participant_ids: ["b"], estimated_cost: 800, place: { id: "park", latitude: 35.8, longitude: 139.8 } },
    ] },
] }] });
const members = [{ user_id: "a", nickname: "나" }, { user_id: "b", nickname: "동행" }];
const serverTrip = { trip_id: "t", currency: "JPY", members, start_date: "2026-12-02", end_date: "2026-12-02" };
const normalized = () => normalizeTrip({ trip: serverTrip, itinerary: raw(), participants: members, user: { id: "a" }, source: "remote" });
const draft = { title: "각자의 새 오후", startTime: "14:15", endTime: "15:45", estimatedCost: 4500 };

test("normalization retains parent title/total cost and uses parent times for every remote branch", () => {
  const t = normalized(), day = t.days[0];
  assert.deepEqual(day.splitBlocks, [{ id: "split", serverItemId: "split", title: "각자의 오후", startTime: "14:00", endTime: "15:30", estimatedCost: 3000 }]);
  assert.deepEqual(day.activities.filter(a => a.parallelBlockId).map(a => a.startTime), ["14:00", "14:00"]);
  assert.equal(t.currency, "JPY");
});

test("a block update moves all sibling branches together and keeps places, names, individual costs and visits", () => {
  const t = normalized();
  t.days[0].activities.find(a => a.id === "split:0").visitedAtByParticipant = { a: "visited" };
  const state = tripReducer(createMainState(t), { type: "splitBlock/update", tripId: "t", dayId: "d", blockId: "split", draft });
  const day = state.trips[0].days[0], branches = day.activities.filter(a => a.parallelBlockId);
  assert.deepEqual(branches.map(a => a.startTime), ["14:15", "14:15"]);
  assert.deepEqual(branches.map(a => a.title), ["카페", "공원"]);
  assert.deepEqual(branches.map(a => a.estimatedCost), [500, 800]);
  assert.equal(branches[0].placeId, "cafe");
  assert.equal(branches[0].visitedAtByParticipant.a, "visited");
  assert.equal(day.splitBlocks[0].estimatedCost, 4500);
  assert.equal(day.splitBlocks[0].title, "각자의 새 오후");
});

test("block collision validation excludes siblings but checks all group participants against external events", async () => {
  const { validateSplitBlock } = await import("./splitBlock.js");
  const day = normalized().days[0];
  assert.equal(validateSplitBlock(draft, day, "split").valid, true);
  const other = { id: "other", title: "다른 일정", startTime: "15:00", endTime: "16:00", participantIds: ["b"] };
  assert.equal(validateSplitBlock(draft, { ...day, activities: [...day.activities, other] }, "split").valid, false);
  assert.equal(validateSplitBlock(draft, { ...day, activities: [...day.activities, { ...other, participantIds: ["z"] }] }, "split").valid, true);
  assert.equal(validateSplitBlock({ ...draft, estimatedCost: 1.5 }, day, "split").valid, false);
});

test("remote block save writes one real parent ID and only supported fields, then reloads all branches", async () => {
  let detail = raw(); const writes = [];
  const repo = createRemoteTripRepository({
    getTripDetail: async () => serverTrip,
    getItineraries: async () => [{ itinerary_id: "it", status: "ACTIVE" }],
    getItineraryDetail: async () => detail,
    updateItineraryItem: async (tripId, itemId, payload) => { writes.push([tripId, itemId, payload]); detail.days[0].items[1] = { ...detail.days[0].items[1], ...payload }; },
  });
  assert.equal(typeof repo.saveBlock, "function");
  const t = normalized(); const fresh = await repo.saveBlock(t, t.days[0], draft, "split");
  assert.deepEqual(writes, [["t", "split", { title: "각자의 새 오후", start_time: "14:15", end_time: "15:45", estimated_cost: 4500 }]]);
  assert.deepEqual(fresh.days[0].activities.filter(a => a.parallelBlockId).map(a => a.startTime), ["14:15", "14:15"]);
});

test("a block edit never writes an old itinerary after a companion activates a new version", async () => {
  let wrote = false; const repo = createRemoteTripRepository({
    getTripDetail: async () => serverTrip,
    getItineraries: async () => [{ itinerary_id: "new", status: "ACTIVE" }],
    getItineraryDetail: async () => ({ ...raw(), itinerary_id: "new" }),
    updateItineraryItem: async () => { wrote = true; },
  });
  assert.equal(typeof repo.saveBlock, "function");
  const t = normalized();
  await assert.rejects(() => repo.saveBlock(t, t.days[0], draft, "split"), /새로고침|새로운/);
  assert.equal(wrote, false);
});

test("block PATCH success followed by GET failure is marked committed so retry cannot duplicate writes", async () => {
  let wrote = 0;
  const repo = createRemoteTripRepository({
    getTripDetail: async () => { if (wrote) throw new Error("offline"); return serverTrip; },
    getItineraries: async () => [{ itinerary_id: "it", status: "ACTIVE" }],
    getItineraryDetail: async () => raw(),
    updateItineraryItem: async () => { wrote++; },
  });
  const t = normalized();
  await assert.rejects(() => repo.saveBlock(t, t.days[0], draft, "split"), (error) => error.committed === true);
  assert.equal(wrote, 1);
});
