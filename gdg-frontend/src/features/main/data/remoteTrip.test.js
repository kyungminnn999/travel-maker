import test from "node:test";
import assert from "node:assert/strict";
import { toItemPayload, createRemoteTripRepository } from "./remoteTrip.js";

const placeId = "957174c3-c09a-408c-b9da-a385b1c5f21a";
test("main refresh follows the current ACTIVE itinerary and never falls back to a draft", async () => {
  const requests = [];
  let active = true;
  const repo = createRemoteTripRepository({
    getTripDetail: async () => ({ trip_id: "t", members: [] }),
    getItineraries: async () => [{ itinerary_id: "draft", status: "DRAFT" }, ...(active ? [{ itinerary_id: "new-active", status: "ACTIVE" }] : [])],
    getItineraryDetail: async (tripId, id) => { requests.push(id); return { itinerary_id: id, days: [] }; },
  });
  const fresh = await repo.load("t", { id: "a" }, undefined, { activeOnly: true });
  assert.equal(fresh.itineraryId, "new-active");
  active = false;
  await assert.rejects(() => repo.load("t", { id: "a" }, undefined, { activeOnly: true }), /확정/);
  assert.deepEqual(requests, ["new-active"]);
});
test("update payload only contains fields the existing backend can update", () => {
  assert.deepEqual(
    toItemPayload({
      title: " 점심 ",
      startTime: "12:00",
      endTime: "13:00",
      estimatedCost: 2000,
      type: "separate",
      placeId: "external-id",
      participantIds: ["a"],
    }),
    {
      title: "점심",
      start_time: "12:00",
      end_time: "13:00",
      estimated_cost: 2000,
    },
  );
});
test("create requires an internal UUID and never sends a Google place ID to the backend", () => {
  const draft = {
    title: "카페",
    startTime: "14:00",
    endTime: "15:00",
    type: "common",
    placeId,
  };
  assert.equal(toItemPayload(draft, { creating: true }).place_id, placeId);
  assert.throws(
    () => toItemPayload({ ...draft, placeId: "ChIJ123" }, { creating: true }),
    /등록된 장소/,
  );
  assert.throws(
    () => toItemPayload({ ...draft, type: "separate" }, { creating: true }),
    /분리/,
  );
});
test("remote loading uses real day and item IDs and surfaces server failures", async () => {
  const api = {
    getTripDetail: async () => ({
      trip_id: "t",
      destination: "도쿄",
      start_date: "2026-12-02",
      end_date: "2026-12-02",
      members: [{ user_id: "a", nickname: "나" }],
    }),
    getItineraries: async () => [{ itinerary_id: "it", status: "ACTIVE" }],
    getItineraryDetail: async () => ({
      itinerary_id: "it",
      days: [
        {
          day_id: "server-day",
          date: "2026-12-02",
          items: [
            {
              item_id: "server-item",
              title: "카페",
              mode: "common",
              start_time: "10:00",
              end_time: "11:00",
              place: { id: placeId, latitude: 35.7, longitude: 139.7 },
            },
          ],
        },
      ],
    }),
  };
  const repo = createRemoteTripRepository(api);
  const loaded = await repo.load("t", { id: "a" });
  assert.equal(loaded.days[0].serverDayId, "server-day");
  assert.equal(loaded.days[0].activities[0].serverItemId, "server-item");
  await assert.rejects(
    () =>
      createRemoteTripRepository({
        ...api,
        getTripDetail: async () => {
          throw Error("서버 연결 실패");
        },
      }).load("t", { id: "a" }),
    /서버 연결 실패/,
  );
});
test("a successful mutation followed by a failed reload is distinguishable from a failed save", async () => {
  let saved = false;
  const api = {
    addItineraryItem: async () => {
      saved = true;
    },
    getTripDetail: async () => {
      throw new Error("network");
    },
    getItineraries: async () => [{ itinerary_id: "it", status: "ACTIVE" }],
    getItineraryDetail: async () => ({}),
  };
  await assert.rejects(
    () =>
      createRemoteTripRepository(api).save(
        { id: "t", itineraryId: "it", userId: "a" },
        { serverDayId: "d", activities: [] },
        {
          title: "카페",
          startTime: "10:00",
          endTime: "11:00",
          placeId,
          type: "common",
        },
      ),
    (error) => saved && error.committed === true && /저장/.test(error.message),
  );
});
