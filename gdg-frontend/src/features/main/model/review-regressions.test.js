import test from "node:test";
import assert from "node:assert/strict";
import * as model from "./trip.js";
import { createTripRepository } from "../data/tripRepository.js";
import { createRemoteTripRepository } from "../data/remoteTrip.js";
import { adaptItineraryDetail } from "../../../services/itineraryAdapter.js";

const people = [
  { id: "a", name: "A" },
  { id: "b", name: "B" },
];
const event = (id, type = "common", extra = {}) => ({
  id,
  title: id,
  startTime: "10:00",
  endTime: "11:00",
  displayOrder: 0,
  type,
  participantIds: type === "separate" ? [id] : ["a", "b"],
  location: { lat: 35.7, lng: 139.7 },
  visitedAtByParticipant: {},
  ...extra,
});
test("malformed split branches do not discard valid branches or crash either adapter", () => {
  const place = {
    id: "p",
    name: "place",
    latitude: 35.7,
    longitude: 139.7,
    image_url: "/assets/quiz-city.png",
  };
  const detail = {
    itinerary_id: "it",
    days: [
      {
        day_id: "d",
        date: "2026-12-02",
        items: [
          {
            item_id: "i",
            title: "split",
            start_time: "10:00",
            end_time: "11:00",
            place,
            mode: "separate",
            separate: [null, { participant_ids: ["a"], place, title: "valid" }],
          },
        ],
      },
    ],
  };
  const normalized = model.normalizeTrip({
    itinerary: detail,
    participants: people,
    user: { id: "a" },
    source: "remote",
  });
  assert.equal(normalized.days[0].activities.length, 1);
  assert.equal(normalized.days[0].activities[0].title, "valid");
  assert.equal(
    adaptItineraryDetail(detail, null, [{ user_id: "a", nickname: "A" }], "a")
      .days[0].schedule[0].split.length,
    1,
  );
});
test("a missing server day is not replaced by another date and its calendar day number stays correct", () => {
  const trip = {
    source: "remote",
    startDate: "2026-12-01",
    endDate: "2026-12-03",
    timeZone: "Asia/Tokyo",
    days: [
      { id: "1", date: "2026-12-01" },
      { id: "3", date: "2026-12-03" },
    ],
  };
  assert.equal(model.selectDay(trip, new Date("2026-12-02T03:00:00Z")), null);
  assert.equal(model.getTripDayNumber(trip, "2026-12-02"), 2);
  assert.equal(
    model.getTripDayNumber({ ...trip, startDate: "" }, "2026-12-02"),
    null,
  );
});
test("map filtering preserves original stop numbers, personal visit state and does not bridge hidden stops", () => {
  const activities = [
    event("unknown", "common", { location: null }),
    event("a", "separate", {
      displayOrder: 1,
      groupId: "a",
      visitedAtByParticipant: { a: "visited" },
    }),
    event("b", "separate", { displayOrder: 2, groupId: "b" }),
    event("meet", "common", {
      displayOrder: 3,
      startTime: "12:00",
      endTime: "13:00",
    }),
  ];
  const full = model.buildMapData(activities, people, { participantId: "a" });
  assert.equal(full.markers[0].number, 2);
  assert.equal(full.markers[0].visited, true);
  const filtered = model.buildMapData(activities, people, {
    type: "separate",
    participantId: "a",
  });
  assert.deepEqual(
    filtered.markers.map((x) => x.id),
    ["a", "b"],
  );
  assert.equal(filtered.segments.length, 0);
});
test("independently added concurrent groups receive separate calendar columns", () => {
  const layout = model.layoutActivities([
    event("a", "separate"),
    event("b", "separate"),
    event("later", "common", { startTime: "11:00", endTime: "12:00" }),
  ]);
  assert.equal(layout.find((x) => x.id === "a").laneCount, 2);
  assert.notEqual(
    layout.find((x) => x.id === "a").lane,
    layout.find((x) => x.id === "b").lane,
  );
  assert.equal(layout.find((x) => x.id === "later").laneCount, 1);
});
test("null participants are rejected before restored screens render", () => {
  const storage = {
    getItem: () =>
      JSON.stringify({
        schemaVersion: 1,
        profile: {},
        trips: [{ id: "t", participants: [null], days: [] }],
      }),
  };
  assert.equal(createTripRepository(storage).load().snapshot, null);
});
test("failed recovery retains the last saved snapshot", () => {
  let value = "previous valid snapshot";
  const storage = {
    getItem: () => value,
    setItem: () => {
      throw Error("quota");
    },
    removeItem: () => {
      value = null;
    },
  };
  const repository = createTripRepository(storage);
  assert.throws(
    () => repository.recover({ schemaVersion: 1, profile: {}, trips: [] }),
    /저장/,
  );
  assert.equal(value, "previous valid snapshot");
});
test("remote history always reads current server itinerary and merges device visits", async () => {
  const current = model.normalizeTrip({
    trip: { trip_id: "t" },
    itinerary: {
      itinerary_id: "old",
      days: [{ day_id: "d", items: [{ item_id: "i", title: "old" }] }],
    },
    user: { id: "a" },
    source: "remote",
  });
  current.days[0].activities[0].visitedAtByParticipant = { a: "visited" };
  const repository = createRemoteTripRepository({
    getTripDetail: async () => ({
      trip_id: "t",
      members: [{ user_id: "a", nickname: "A" }],
    }),
    getItineraries: async () => [{ itinerary_id: "new", status: "ACTIVE" }],
    getItineraryDetail: async (_tripId, id) => ({
      itinerary_id: id,
      days: [{ day_id: "d", items: [{ item_id: "i", title: "server new" }] }],
    }),
  });
  const loaded = await repository.loadHistory(current, { id: "a" }, [current]);
  assert.equal(loaded.itineraryId, "new");
  assert.equal(loaded.days[0].activities[0].title, "server new");
  assert.equal(
    loaded.days[0].activities[0].visitedAtByParticipant.a,
    "visited",
  );
});
