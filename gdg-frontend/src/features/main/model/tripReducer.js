import { sortActivities, rememberTripVisits, withTripVisits } from "./trip.js";
import { isTimeZone } from "./timeZone.js";
import { getSplitBlock, validateSplitBlock } from "./splitBlock.js";

export function createMainState(trip, profile = {}) {
  return {
    schemaVersion: 1,
    profile,
    activeTripId: trip?.id ?? null,
    trips: trip ? [trip] : [],
    lastScreen: "main",
    tripTimeZones: {},
    visitRecords: trip ? { [trip.id]: rememberTripVisits(trip) } : {},
  };
}
export function restoreMainState(
  saved,
  trip,
  profile,
  { remote = false } = {},
) {
  if (!saved) return createMainState(trip, profile);
  if (!remote) return saved;
  const base = {
    ...saved,
    profile: {
      ...saved.profile,
      ...profile,
      photo: profile.photo || "",
      defaultPhoto: "",
      localPhoto: false,
    },
  };
  return trip
    ? tripReducer(base, { type: "trip/replace", trip })
    : { ...base, activeTripId: null };
}
export function tripReducer(state, action) {
  if (action.type === "trip/timeZone") {
    if (!isTimeZone(action.timeZone)) throw new Error("올바른 여행지 시간대를 선택해 주세요.");
    if (!state.trips.some((trip) => trip.id === action.tripId)) throw new Error("여행을 다시 불러와 주세요.");
    return { ...state, tripTimeZones: { ...state.tripTimeZones, [action.tripId]: action.timeZone } };
  }
  if (action.type === "profile/update")
    return { ...state, profile: { ...state.profile, ...action.profile } };
  if (action.type === "screen/set")
    return { ...state, lastScreen: action.screen };
  if (action.type === "trip/select")
    return { ...state, activeTripId: action.tripId };
  if (action.type === "trip/replace" || action.type === "trip/start") {
    const old = state.trips.find((x) => x.id === action.trip.id);
    const records = rememberTripVisits(action.trip, rememberTripVisits(old, state.visitRecords?.[action.trip.id]));
    const next = withTripVisits(action.trip, records);
    return {
      ...state,
      activeTripId: action.trip.id,
      visitRecords: { ...state.visitRecords, [action.trip.id]: records },
      trips: state.trips.some((x) => x.id === next.id)
        ? state.trips.map((x) => (x.id === next.id ? next : x))
        : [...state.trips, next],
    };
  }
  if (action.type === "trip/complete")
    return {
      ...state,
      activeTripId:
        state.activeTripId === action.tripId ? null : state.activeTripId,
      trips: state.trips.map((x) =>
        x.id === action.tripId ? { ...x, status: "completed" } : x,
      ),
    };
  const next = {
    ...state,
    trips: state.trips.map((trip) => {
      if (trip.id !== action.tripId) return trip;
      return {
        ...trip,
        days: trip.days.map((day) => {
          if (day.id !== action.dayId) return day;
          if (action.type === "splitBlock/update") {
            const validation = validateSplitBlock(action.draft, day, action.blockId);
            if (!validation.valid) throw new Error(Object.values(validation.errors).join(" "));
            const block = getSplitBlock(day, action.blockId);
            const updated = { id: block.id, serverItemId: block.serverItemId, title: action.draft.title.trim(), startTime: action.draft.startTime, endTime: action.draft.endTime, estimatedCost: Number(action.draft.estimatedCost) };
            return { ...day,
              splitBlocks: [...(Array.isArray(day.splitBlocks) ? day.splitBlocks : []).filter((b) => b.id !== block.id), updated],
              activities: sortActivities(day.activities.map((a) => a.parallelBlockId === block.id ? { ...a, startTime: updated.startTime, endTime: updated.endTime } : a)),
            };
          }
          let activities = day.activities;
          if (action.type === "activity/add")
            activities = [...activities, action.activity];
          if (action.type === "activity/update") {
            const updated = { ...action.activity };
            if (
              updated.parallelBlockId &&
              (updated.type !== "separate" ||
                activities.some(
                  (other) =>
                    other.id !== updated.id &&
                    other.parallelBlockId === updated.parallelBlockId &&
                    (other.startTime !== updated.startTime ||
                      other.endTime !== updated.endTime),
                ))
            )
              updated.parallelBlockId = null;
            activities = activities.map((x) =>
              x.id === updated.id ? updated : x,
            );
          }
          if (action.type === "activity/delete")
            activities = activities.filter((x) => x.id !== action.activityId);
          if (action.type === "visit/toggle")
            activities = activities.map((x) => {
              if (
                x.id !== action.activityId ||
                !x.participantIds.includes(action.participantId)
              )
                return x;
              const visits = { ...x.visitedAtByParticipant };
              if (visits[action.participantId])
                delete visits[action.participantId];
              else visits[action.participantId] = action.at;
              return { ...x, visitedAtByParticipant: visits };
            });
          return { ...day, activities: sortActivities(activities) };
        }),
      };
    }),
  };
  if (action.type === "visit/toggle") {
    const activity = next.trips.find((t) => t.id === action.tripId)?.days.find((d) => d.id === action.dayId)?.activities.find((a) => a.id === action.activityId);
    if (activity) return { ...next, visitRecords: { ...state.visitRecords,
      [action.tripId]: { ...state.visitRecords?.[action.tripId], [activity.id]: { ...activity.visitedAtByParticipant } },
    } };
  }
  return next;
}
