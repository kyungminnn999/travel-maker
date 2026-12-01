import test from "node:test";
import assert from "node:assert/strict";
import { createMainState, tripReducer } from "./tripReducer.js";
import { getSplitBlock } from "./splitBlock.js";
import { createRemoteTripRepository } from "../data/remoteTrip.js";
import { withTripVisits } from "./trip.js";

const event = (id) => ({ id, participantIds: ["a"], visitedAtByParticipant: {} });
const version = (id, itemId) => ({ id: "t", userId: "a", itineraryId: id, source: "remote", days: [{ id: "d", activities: [event(itemId)] }] });
test("unchanged visit overlays preserve the map activity reference on clock-only renders", () => {
  const t = version("v1", "old");
  t.days[0].activities[0].visitedAtByParticipant = { a: "visited" };
  assert.equal(withTripVisits(t, { old: { a: "visited" } }).days[0].activities, t.days[0].activities);
  const cleared = withTripVisits(t, { old: {} });
  assert.deepEqual(cleared.days[0].activities[0].visitedAtByParticipant, {});
  assert.equal(t.days[0].activities[0].visitedAtByParticipant.a, "visited");
});
test("visits survive switching V1 to V2 and returning to exact V1 IDs; deliberate unmarks stay unmarked", () => {
  let s = createMainState(version("v1", "old"));
  s = tripReducer(s, { type: "visit/toggle", tripId: "t", dayId: "d", activityId: "old", participantId: "a", at: "visited" });
  s = tripReducer(s, { type: "trip/replace", trip: version("v2", "new") });
  assert.deepEqual(s.trips[0].days[0].activities[0].visitedAtByParticipant, {});
  s = tripReducer(s, { type: "trip/replace", trip: version("v1", "old") });
  assert.equal(s.trips[0].days[0].activities[0].visitedAtByParticipant.a, "visited");
  s = tripReducer(s, { type: "visit/toggle", tripId: "t", dayId: "d", activityId: "old", participantId: "a" });
  s = tripReducer(s, { type: "trip/replace", trip: version("v2", "new") });
  s = tripReducer(s, { type: "trip/replace", trip: version("v1", "old") });
  assert.deepEqual(s.trips[0].days[0].activities[0].visitedAtByParticipant, {});
});

test("malformed optional split metadata falls back to real activities instead of crashing", () => {
  const day = { splitBlocks: [null, { id: "b", estimatedCost: null }], activities: [{ ...event("branch"), parallelBlockId: "b", title: "카페", startTime: "14:00", endTime: "15:00" }] };
  const b = getSplitBlock(day, "b");
  assert.equal(b.startTime, "14:00");
  assert.equal(b.estimatedCost, 0);
});

const original = () => ({ id: "b", serverItemId: "b", title: "이전 이름", startTime: "14:00", endTime: "15:00", estimatedCost: 1000, hasMetadata: true });
const makeRepository = (freshChanges = {}, activateAfterPatch = false) => {
  let patched = false; const writes = [];
  const raw = () => ({ itinerary_id: patched && activateAfterPatch ? "v2" : "v1", days: [{ day_id: "d", date: "2026-12-02", items: [{ item_id: "b", title: "이전 이름", start_time: "14:00", end_time: "15:00", estimated_cost: 1000, ...freshChanges, separate: [{ title: "카페", participant_ids: ["a"] }] }] }] });
  const repo = createRemoteTripRepository({
    getTripDetail: async () => ({ trip_id: "t", members: [{ user_id: "a" }] }),
    getItineraries: async () => [{ itinerary_id: patched && activateAfterPatch ? "v2" : "v1", status: "ACTIVE" }],
    getItineraryDetail: async (tripId, id) => ({ ...raw(), itinerary_id: id }),
    updateItineraryItem: async (tripId, id, body) => { writes.push(body); patched = true; },
  });
  return { repo, writes };
};
const currentTrip = () => ({ id: "t", userId: "a", itineraryId: "v1", source: "remote" });
test("time-only block edits do not revert a companion's new name or budget", async () => {
  const { repo, writes } = makeRepository({ title: "동행자의 새 이름", estimated_cost: 5000 });
  await repo.saveBlock(currentTrip(), { id: "d" }, { ...original(), startTime: "14:15" }, "b", original());
  assert.deepEqual(writes, [{ start_time: "14:15" }]);
});
test("same-field companion edits produce a conflict instead of a silent overwrite", async () => {
  const { repo, writes } = makeRepository({ start_time: "14:30" });
  await assert.rejects(() => repo.saveBlock(currentTrip(), { id: "d" }, { ...original(), startTime: "14:15" }, "b", original()), /동행자|변경/);
  assert.equal(writes.length, 0);
});
test("post-commit block reads follow ACTIVE if it changes during the write", async () => {
  const { repo } = makeRepository({}, true);
  const fresh = await repo.saveBlock(currentTrip(), { id: "d" }, { ...original(), startTime: "14:15" }, "b", original());
  assert.equal(fresh.itineraryId, "v2");
});
test("a removed edit target can never fall through to adding a new itinerary item", async () => {
  let added = false;
  const repo = createRemoteTripRepository({
    addItineraryItem: async () => { added = true; },
    getTripDetail: async () => ({ trip_id: "t", members: [] }),
    getItineraryDetail: async () => ({ itinerary_id: "v2", days: [] }),
  });
  await assert.rejects(() => repo.save({ id: "t", itineraryId: "v2", userId: "a" }, { serverDayId: "d", activities: [] },
    { title: "기존 초안", startTime: "10:00", endTime: "11:00", type: "common", placeId: "957174c3-c09a-408c-b9da-a385b1c5f21a" }, undefined,
    { expectedItemId: "removed" }), /수정|변경/);
  assert.equal(added, false);
});
test("ordinary edits also refuse an archived itinerary after a companion activates a new version", async () => {
  let wrote = false;
  const repo = createRemoteTripRepository({
    getItineraries: async () => [{ itinerary_id: "v2", status: "ACTIVE" }],
    updateItineraryItem: async () => { wrote = true; },
    getTripDetail: async () => ({ trip_id: "t", members: [] }),
    getItineraryDetail: async () => ({ itinerary_id: "v2", days: [] }),
  });
  await assert.rejects(() => repo.save(currentTrip(), { id: "d" }, { title: "기존 초안", startTime: "10:00", endTime: "11:00" },
    { id: "old", serverItemId: "old" }, { expectedItemId: "old" }), /새로고침|새로운/);
  assert.equal(wrote, false);
});
