import test from "node:test";
import assert from "node:assert/strict";
import { createMainState, tripReducer, restoreMainState } from "./tripReducer.js";
import { normalizeTrip, selectDay, selectCurrentEvents, dateKey } from "./trip.js";

const trip = () => ({ id: "t", source: "remote", userId: "a", timeZone: "Asia/Tokyo", days: [
  { id: "d1", date: "2026-12-01", activities: [{ id: "night", startTime: "18:00", endTime: "20:00", participantIds: ["a"], visitedAtByParticipant: { a: "visited" } }] },
  { id: "d2", date: "2026-12-02", activities: [] },
] });

test("a chosen time zone belongs to one trip and survives a fresh server snapshot", () => {
  let state = createMainState(trip(), { id: "a" });
  state = tripReducer(state, { type: "trip/timeZone", tripId: "t", timeZone: "America/New_York" });
  assert.equal(state.tripTimeZones.t, "America/New_York");
  state = tripReducer(state, { type: "trip/replace", trip: trip() });
  const restored = restoreMainState(state, trip(), { id: "a" }, { remote: true });
  assert.deepEqual(restored.tripTimeZones, { t: "America/New_York" });
  assert.equal(restored.trips[0].days[0].activities[0].visitedAtByParticipant.a, "visited");
  assert.throws(() => tripReducer(state, { type: "trip/timeZone", tripId: "t", timeZone: "Invalid/Zone" }), /시간대/);
});

test("invalid server time zones cannot make trip screens throw Intl errors", () => {
  const t = normalizeTrip({ trip: { time_zone: "Invalid/Zone" } });
  assert.equal(t.timeZone, "Asia/Tokyo");
  assert.doesNotThrow(() => dateKey(new Date("2026-12-02T00:30:00Z"), t.timeZone));
});

test("the selected destination zone controls the day and personal current event without changing wall times", async () => {
  const { withTripTimeZone } = await import("./timeZone.js");
  const original = trip();
  const zoned = withTripTimeZone(original, { t: "America/New_York", another: "Europe/Paris" });
  const now = new Date("2026-12-02T00:30:00Z");
  assert.equal(selectDay(zoned, now).id, "d1");
  assert.equal(selectDay(original, now).id, "d2");
  assert.equal(selectCurrentEvents(zoned.days[0], now, zoned.timeZone, "a").current[0].id, "night");
  assert.equal(zoned.days[0].activities[0].startTime, "18:00");
  assert.equal(withTripTimeZone(original, { another: "Europe/Paris" }).timeZone, "Asia/Tokyo");
  assert.equal(withTripTimeZone(original, { t: "Invalid/Zone" }).timeZone, "Asia/Tokyo");
});

test("zone labels use current DST offsets and searchable Korean city names", async () => {
  const { timeZoneLabel, timeZoneChoices } = await import("./timeZone.js");
  assert.match(timeZoneLabel("America/New_York", new Date("2026-01-15T12:00:00Z")), /UTC-05:00/);
  assert.match(timeZoneLabel("America/New_York", new Date("2026-07-15T12:00:00Z")), /UTC-04:00/);
  assert.ok(timeZoneChoices("서울").includes("Asia/Seoul"));
  assert.ok(timeZoneChoices("America/New_York").includes("America/New_York"));
  assert.ok(timeZoneChoices("Los Angeles").includes("America/Los_Angeles"));
});
