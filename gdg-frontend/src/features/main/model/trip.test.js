import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeTrip,
  selectDay,
  selectCurrentEvents,
  filterActivities,
  validateActivity,
  buildMapData,
  getVisitProgress,
  dateKey,
  formatDate,
} from "./trip.js";
import {
  tripReducer,
  createMainState,
  restoreMainState,
} from "./tripReducer.js";
import { createTripRepository } from "../data/tripRepository.js";

const members = [
  { user_id: "a", nickname: "나" },
  { user_id: "b", nickname: "민지" },
];
const place = (id, latitude, longitude) => ({
  id,
  name: id,
  latitude,
  longitude,
});
const item = (id, start, end, extra = {}) => ({
  item_id: id,
  title: id,
  start_time: start,
  end_time: end,
  mode: "common",
  place: place(id, 35.71, 139.79),
  ...extra,
});
const detail = () => ({
  itinerary_id: "it-1",
  days: [
    {
      day_id: "d-1",
      date: "2026-12-02",
      items: [
        item("breakfast", "09:00", "10:00"),
        item("split", "11:00", "12:00", {
          mode: "separate",
          place: null,
          separate: [
            {
              participant_ids: ["a"],
              title: "카페",
              place: place("cafe", 35.72, 139.78),
            },
            {
              participant_ids: ["b"],
              title: "쇼핑",
              place: place("shop", 35.73, 139.8),
            },
          ],
        }),
        item("meet", "13:00", "14:00"),
        item("alternate", "15:00", "16:00", {
          mode: "alternate",
          picked_by: ["b"],
        }),
      ],
    },
  ],
});
const makeTrip = (itinerary = detail(), extra = {}) =>
  normalizeTrip({
    itinerary,
    trip: {
      trip_id: "t-1",
      start_date: "2026-12-02",
      end_date: "2026-12-02",
      destination: "도쿄",
    },
    participants: members,
    user: { id: "a" },
    source: "remote",
    ...extra,
  });

test("server identifiers and real coordinates survive normalization; split branches share parent", () => {
  const trip = makeTrip();
  assert.equal(trip.itineraryId, "it-1");
  assert.equal(trip.days[0].id, "d-1");
  const branches = trip.days[0].activities.filter((x) => x.type === "separate");
  assert.equal(branches.length, 2);
  assert.equal(branches[0].serverItemId, "split");
  assert.equal(branches[0].parallelBlockId, branches[1].parallelBlockId);
  assert.notEqual(branches[0].groupId, branches[1].groupId);
  assert.deepEqual(branches[0].location, { lat: 35.72, lng: 139.78 });
});
test("alternate means everyone attends, picked_by only records whose preference it is", () => {
  const event = makeTrip().days[0].activities.at(-1);
  assert.deepEqual(event.participantIds, ["a", "b"]);
  assert.deepEqual(event.pickedBy, ["b"]);
});
test("malformed input is empty and x/y screen coordinates never become geographic coordinates", () => {
  assert.equal(normalizeTrip({ itinerary: null }).days.length, 0);
  const trip = makeTrip({
    days: [
      { items: [item("bad", "09:00", "10:00", { place: { x: 22, y: 30 } })] },
    ],
  });
  assert.equal(trip.days[0].activities[0].location, null);
  assert.equal(
    buildMapData(trip.days[0].activities, trip.participants).markers.length,
    0,
  );
});
test("demo fills missing dates but remote never invents server days", () => {
  const args = { dates: { start: "2026-12-02", end: "2026-12-06" } };
  assert.equal(makeTrip(detail(), { ...args, source: "demo" }).days.length, 5);
  assert.equal(makeTrip(detail(), args).days.length, 1);
  assert.throws(
    () =>
      makeTrip(
        { days: [{}, {}] },
        { source: "demo", dates: { start: "2026-12-02", end: "2026-12-02" } },
      ),
    /기간/,
  );
});
test("Japan midnight and dates before or after a trip select the correct day", () => {
  const trip = makeTrip(detail(), {
    source: "demo",
    dates: { start: "2026-12-02", end: "2026-12-04" },
  });
  assert.equal(
    selectDay(trip, new Date("2026-12-02T15:01:00Z")).date,
    "2026-12-03",
  );
  assert.equal(
    selectDay(trip, new Date("2026-12-01T00:00:00Z")).date,
    "2026-12-02",
  );
  assert.equal(
    selectDay(trip, new Date("2026-12-10T00:00:00Z")).date,
    "2026-12-04",
  );
});
test("current event is personal and the next event is not another group's simultaneous activity", () => {
  const day = makeTrip().days[0];
  const result = selectCurrentEvents(
    day,
    new Date("2026-12-02T02:30:00Z"),
    "Asia/Tokyo",
    "a",
  );
  assert.equal(result.current[0].title, "카페");
  assert.equal(result.next[0].title, "meet");
  assert.equal(result.previous[0].title, "breakfast");
  assert.equal(filterActivities(day.activities, "separate").length, 2);
});
test("map branches connect the preceding shared stop to the subsequent shared reunion, never branch to branch", () => {
  const trip = makeTrip();
  const data = buildMapData(trip.days[0].activities, trip.participants);
  assert.deepEqual(data.meetingIds, ["meet"]);
  assert.ok(
    data.segments.some((s) => s.from === "breakfast" && s.to === "split:0"),
  );
  assert.ok(data.segments.some((s) => s.from === "split:1" && s.to === "meet"));
  assert.ok(
    !data.segments.some((s) => s.from === "split:0" && s.to === "split:1"),
  );
});
test("missing coordinates break connections instead of silently linking past an unknown stop", () => {
  const trip = makeTrip({
    days: [
      {
        items: [
          item("one", "09:00", "10:00"),
          item("unknown", "11:00", "12:00", { place: null }),
          item("three", "13:00", "14:00"),
        ],
      },
    ],
  });
  assert.equal(
    buildMapData(trip.days[0].activities, trip.participants).segments.length,
    0,
  );
});
test("time validation catches backwards ranges and overlaps for shared participants", () => {
  const day = makeTrip().days[0];
  assert.equal(
    validateActivity(
      {
        title: "",
        startTime: "10:00",
        endTime: "09:00",
        participantIds: ["a"],
      },
      day,
    ).valid,
    false,
  );
  assert.equal(
    validateActivity(
      {
        title: "test",
        startTime: "09:30",
        endTime: "10:30",
        participantIds: ["a"],
      },
      day,
    ).valid,
    false,
  );
  assert.equal(
    validateActivity(
      {
        title: "test",
        startTime: "11:15",
        endTime: "11:45",
        participantIds: ["a"],
      },
      day,
      "split:0",
    ).valid,
    true,
  );
});
test("visit progress is personal and toggling another participant does not mark me visited", () => {
  const trip = makeTrip();
  const day = trip.days[0];
  day.activities[0].visitedAtByParticipant = { b: "now" };
  assert.deepEqual(getVisitProgress(day, "a"), { visited: 0, total: 4 });
});
test("editing, deleting, visits and local completion preserve trip history and independent profile", () => {
  const trip = makeTrip(detail(), { source: "demo" });
  let state = createMainState(trip, { id: "a", name: "여행자" });
  state = tripReducer(state, {
    type: "activity/update",
    tripId: trip.id,
    dayId: "d-1",
    activity: { ...trip.days[0].activities[0], title: "새 이름" },
  });
  assert.equal(state.trips[0].days[0].activities[0].title, "새 이름");
  state = tripReducer(state, {
    type: "visit/toggle",
    tripId: trip.id,
    dayId: "d-1",
    activityId: "breakfast",
    participantId: "a",
    at: "now",
  });
  assert.equal(
    state.trips[0].days[0].activities[0].visitedAtByParticipant.a,
    "now",
  );
  state = tripReducer(state, {
    type: "activity/delete",
    tripId: trip.id,
    dayId: "d-1",
    activityId: "breakfast",
  });
  assert.equal(state.trips[0].days[0].activities.length, 4);
  state = tripReducer(state, { type: "trip/complete", tripId: trip.id });
  assert.equal(state.activeTripId, null);
  assert.equal(state.trips[0].status, "completed");
  assert.equal(state.profile.name, "여행자");
});
test("storage restores snapshots, reports corrupt JSON and never claims success on quota errors", () => {
  const values = new Map();
  const storage = {
    getItem: (k) => values.get(k) ?? null,
    setItem: (k, v) => values.set(k, v),
    removeItem: (k) => values.delete(k),
  };
  const repo = createTripRepository(storage);
  const state = createMainState(makeTrip(), { id: "a" });
  repo.save(state);
  assert.equal(repo.load().snapshot.activeTripId, "t-1");
  values.set(repo.key, "{bad");
  assert.match(repo.load().error, /저장/);
  const failing = createTripRepository({
    ...storage,
    setItem: () => {
      throw Error("quota");
    },
  });
  assert.throws(() => failing.save(state), /저장/);
});
test("remote bootstrap uses the account photo over legacy local photos while preserving visits", () => {
  const trip = makeTrip(),
    state = createMainState(trip, {
      id: "a",
      name: "old",
      tags: ["old"],
      photo: "local-photo",
      localPhoto: true,
    });
  state.trips[0].days[0].activities[0].visitedAtByParticipant = {
    a: "visited",
  };
  const fresh = makeTrip();
  fresh.days[0].activities[0].title = "server-new";
  const restored = restoreMainState(
    state,
    fresh,
    { id: "a", name: "new", tags: ["new"], photo: "google-photo" },
    { remote: true },
  );
  assert.equal(restored.trips[0].days[0].activities[0].title, "server-new");
  assert.equal(
    restored.trips[0].days[0].activities[0].visitedAtByParticipant.a,
    "visited",
  );
  assert.deepEqual(restored.profile.tags, ["new"]);
  assert.equal(restored.profile.photo, "google-photo");
  assert.equal(restored.profile.localPhoto, false);
  assert.equal(
    restoreMainState(state, null, { id: "a" }, { remote: true }).activeTripId,
    null,
  );
});
test("an account photo reset remains empty while demo photos stay local", () => {
  const saved = createMainState(null, {
    id: "a", photo: "legacy-photo", defaultPhoto: "legacy-default", localPhoto: true,
  });
  const remote = restoreMainState(saved, null, { id: "a", photo: "" }, { remote: true });
  assert.equal(remote.profile.photo, "");
  assert.equal(remote.profile.defaultPhoto, "");
  assert.equal(restoreMainState(saved, null, { id: "a", photo: null }, { remote: true }).profile.photo, "");
  assert.equal(restoreMainState(saved, null, { id: "a", photo: "" }).profile.photo, "legacy-photo");
});
test("impossible or invalid dates do not crash display or become valid trip dates", () => {
  assert.equal(dateKey("2026-02-31"), "");
  assert.equal(formatDate("bad-date"), "");
  const trip = normalizeTrip({
    itinerary: { days: [{ date: "bad-date", items: [] }] },
  });
  assert.equal(trip.days[0].date, "");
});
test("rescheduling a split branch detaches it from the simultaneous block", () => {
  const trip = makeTrip(detail(), { source: "demo" });
  const branch = trip.days[0].activities.find((x) => x.id === "split:0");
  const next = tripReducer(createMainState(trip), {
    type: "activity/update",
    tripId: trip.id,
    dayId: "d-1",
    activity: { ...branch, startTime: "17:00", endTime: "18:00" },
  });
  assert.equal(
    next.trips[0].days[0].activities.find((x) => x.id === branch.id)
      .parallelBlockId,
    null,
  );
});
test("structurally corrupted snapshots are rejected before rendering", () => {
  const repo = createTripRepository({
    getItem: () =>
      JSON.stringify({
        schemaVersion: 1,
        profile: {},
        trips: [{ id: "x", days: [{ activities: [null] }] }],
      }),
  });
  assert.equal(repo.load().snapshot, null);
  assert.ok(repo.load().error);
});
