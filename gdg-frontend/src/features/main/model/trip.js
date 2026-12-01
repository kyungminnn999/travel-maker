import { resolveTimeZone } from "./timeZone.js";
import { resolvePlaceImage } from "../../../services/itineraryAdapter.js";

export const TYPES = [
  { id: "common", label: "공통 일정" },
  { id: "separate", label: "분리 일정" },
  { id: "alternate", label: "번갈아 일정" },
];

export const makeId = () => globalThis.crypto.randomUUID();
const asArray = (value) => (Array.isArray(value) ? value : []);
export function dateKey(value, timeZone = "Asia/Tokyo") {
  if (!value) return "";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const parsed = new Date(value + "T12:00:00Z");
    return Number.isFinite(parsed.getTime()) &&
      parsed.toISOString().slice(0, 10) === value
      ? value
      : "";
  }
  const date = value instanceof Date ? value : new Date(value);
  if (!Number.isFinite(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: resolveTimeZone(timeZone),
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}
export function addDays(date, amount) {
  const value = new Date(date + "T12:00:00Z");
  if (!Number.isFinite(value.getTime())) return "";
  value.setUTCDate(value.getUTCDate() + amount);
  return value.toISOString().slice(0, 10);
}
export function formatDate(value, options = {}) {
  if (!dateKey(value)) return "";
  return new Intl.DateTimeFormat("ko-KR", {
    month: "long",
    day: "numeric",
    ...options,
    timeZone: "UTC",
  }).format(new Date(value + "T12:00:00Z"));
}
export function formatDateRange(start, end) {
  if (!start || !end) return "여행 날짜 미정";
  return start.replaceAll("-", ".") + " – " + end.slice(5).replaceAll("-", ".");
}
export const timeMinutes = (value) => {
  if (!/^\d{2}:\d{2}$/.test(value ?? "")) return NaN;
  const [h, m] = value.split(":").map(Number);
  return h < 24 && m < 60 ? h * 60 + m : NaN;
};
const normalizeTime = (value) =>
  typeof value === "string" && Number.isFinite(timeMinutes(value.slice(0, 5)))
    ? value.slice(0, 5)
    : "";
export const sortActivities = (activities) =>
  [...activities].sort(
    (a, b) =>
      (timeMinutes(a.startTime) || 0) - (timeMinutes(b.startTime) || 0) ||
      a.displayOrder - b.displayOrder,
  );
export function locationOf(value) {
  const lat = value?.lat ?? value?.latitude;
  const lng = value?.lng ?? value?.longitude;
  return typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180
    ? { lat, lng }
    : null;
}
export function normalizeTrip(
  {
    itinerary,
    trip = {},
    dates,
    participants = [],
    user = {},
    travelDetails = {},
    source = "demo",
  } = {},
  createId = makeId,
) {
  const people = asArray(participants)
    .filter((p) => p && typeof p === "object")
    .map((p, index) => ({
      id: String(p.user_id ?? p.id ?? "person-" + index),
      name: p.nickname ?? p.name ?? "동행자",
      photo: p.profile_image_url ?? p.avatar ?? "",
      interests: p.interests ?? "",
    }));
  const userId = String(user.id ?? user.user_id ?? people[0]?.id ?? "me");
  if (!people.some((p) => p.id === userId))
    people.unshift({
      id: userId,
      name: user.nickname ?? user.name ?? "나",
      photo: user.profile_image_url ?? user.picture ?? "",
    });
  const allIds = people.map((p) => p.id);
  const labelFor = (ids) =>
    ids
      .map((id) =>
        id === userId
          ? "나"
          : (people.find((p) => p.id === id)?.name ?? "동행자"),
      )
      .join(" · ");
  const resolveIds = (value, label) => {
    if (Array.isArray(value) && value.length) return value.map(String);
    if (label)
      return people
        .filter((p) =>
          String(label)
            .split(/[·,]/)
            .map((x) => x.trim())
            .includes(p.id === userId ? "나" : p.name),
        )
        .map((p) => p.id);
    return [];
  };
  const rawDays = asArray(itinerary?.days);
  const startDate =
    dateKey(dates?.start) ||
    dateKey(trip.start_date) ||
    dateKey(itinerary?.startDate) ||
    dateKey(rawDays[0]?.date) ||
    "";
  const endDate =
    dateKey(dates?.end) ||
    dateKey(trip.end_date) ||
    dateKey(itinerary?.endDate) ||
    dateKey(rawDays.at(-1)?.date) ||
    startDate;
  if (startDate && endDate && endDate < startDate)
    throw new Error("여행 기간을 확인해 주세요.");
  const days = rawDays.map((raw, dayIndex) => {
    const splitBlocks = [];
    const activities = asArray(
      raw?.items ?? raw?.schedule ?? raw?.activities,
    ).flatMap((event, eventIndex) => {
      if (!event || typeof event !== "object") return [];
      const parentId = String(
        event.item_id ??
          event.id ??
          (source === "remote"
            ? "missing-item-" + dayIndex + "-" + eventIndex
            : createId()),
      );
      const branches = asArray(event.separate ?? event.split).filter(
        (branch) => branch && typeof branch === "object",
      );
      const type = branches.length
        ? "separate"
        : ["common", "separate", "alternate"].includes(event.mode ?? event.type)
          ? (event.mode ?? event.type)
          : "common";
      const parent = {
        id: parentId,
        serverItemId: event.item_id ?? event.serverItemId ?? (source === "remote" ? event.id ?? null : null),
        title: event.title || "각자의 취향을 즐기는 시간",
        startTime: normalizeTime(event.start_time ?? event.startTime ?? event.time),
        endTime: normalizeTime(event.end_time ?? event.endTime),
        estimatedCost: Number(event.estimated_cost ?? event.estimatedCost ?? 0),
      };
      if (branches.length) splitBlocks.push(parent);
      const normalizeEvent = (branch, branchIndex) => {
        const ids =
          type === "separate"
            ? resolveIds(
                branch.participant_ids ?? branch.participantIds,
                branch.label ?? event.companions,
              )
            : allIds;
        const place = branch.place ?? (!branches.length ? event.place : null);
        return {
          id: branches.length ? parentId + ":" + branchIndex : parentId,
          serverItemId:
            event.item_id ??
            event.serverItemId ??
            (source === "remote" ? (event.id ?? null) : null),
          displayOrder: event.display_order ?? event.displayOrder ?? eventIndex,
          title: branch.title || place?.name || "이름 없는 일정",
          startTime: normalizeTime(
            (branches.length && source === "remote" && parent.startTime) || (branch.start_time ??
              branch.startTime ??
              event.start_time ??
              event.startTime ??
              event.time),
          ),
          endTime: normalizeTime(
            (branches.length && source === "remote" && parent.endTime) || (branch.end_time ??
              branch.endTime ??
              event.end_time ??
              event.endTime),
          ),
          type,
          participantIds: ids,
          participantLabel: labelFor(ids) || branch.label || "참여자 정보 없음",
          groupId:
            type === "separate"
              ? [...ids].sort().join("|") ||
                branch.label ||
                "unassigned-" + branchIndex
              : "all",
          parallelBlockId: branches.length
            ? parentId
            : (event.parallelBlockId ?? null),
          pickedBy: asArray(event.picked_by ?? event.pickedBy).map(String),
          placeId: place?.id ?? branch.placeId ?? null,
          location: locationOf(place) ?? locationOf(branch.location),
          address: place?.address ?? branch.address ?? "",
          description: branch.description ?? "",
          recommendationReason:
            branch.recommendation_reason ??
            branch.recommendationReason ??
            event.recommendation_reason ??
            event.recommendationReason ??
            "",
          image: resolvePlaceImage({ ...place, image_url: place?.image_url || branch.image }, branch.title),
          estimatedCost: Number(
            branch.estimated_cost ??
              branch.estimatedCost ??
              event.estimated_cost ??
              event.estimatedCost ??
              0,
          ),
          visitedAtByParticipant: branch.visitedAtByParticipant ?? {},
        };
      };
      return branches.length
        ? branches.map(normalizeEvent)
        : [normalizeEvent(event, 0)];
    });
    return {
      id: String(
        raw?.day_id ??
          raw?.id ??
          (source === "remote" ? "missing-day-" + dayIndex : createId()),
      ),
      serverDayId:
        raw?.day_id ?? (source === "remote" ? (raw?.id ?? null) : null),
      date:
        dateKey(raw?.date) || (startDate ? addDays(startDate, dayIndex) : ""),
      dayNumber:
        getTripDayNumber(
          { startDate, endDate },
          dateKey(raw?.date) || addDays(startDate, dayIndex),
        ) ??
        raw?.day_number ??
        raw?.dayNumber ??
        dayIndex + 1,
      title: raw?.title || "우리의 여행",
      activities: sortActivities(activities),
      splitBlocks,
    };
  });
  if (source === "demo" && startDate && endDate) {
    const expected =
      Math.round(
        (new Date(endDate + "T12:00:00Z") -
          new Date(startDate + "T12:00:00Z")) /
          86400000,
      ) + 1;
    if (days.length > expected)
      throw new Error(
        "일정이 선택한 여행 기간보다 길어요. 기간을 확인해 주세요.",
      );
    for (let index = days.length; index < expected; index++)
      days.push({
        id: createId(),
        serverDayId: null,
        date: addDays(startDate, index),
        dayNumber: index + 1,
        title: "새로운 하루",
        activities: [],
      });
    days.forEach((day, index) => {
      day.date = addDays(startDate, index);
    });
  }
  return {
    id: String(trip.trip_id ?? trip.id ?? itinerary?.tripId ?? createId()),
    source,
    userId,
    itineraryId: itinerary?.itinerary_id ?? itinerary?.itineraryId ?? null,
    version: itinerary?.version ?? 1,
    title:
      trip.title ||
      itinerary?.title ||
      (trip.destination ?? itinerary?.city ?? "우리") + " 여행",
    city: trip.destination || itinerary?.city || "도쿄",
    destination: trip.destination || itinerary?.destination || "일본",
    timeZone: resolveTimeZone(trip.time_zone || itinerary?.timeZone),
    currency: trip.currency || itinerary?.currency || "KRW",
    startDate,
    endDate,
    participants: people,
    travelDetails,
    days,
    status:
      String(trip.status ?? itinerary?.status ?? "active").toLowerCase() ===
      "completed"
        ? "completed"
        : "active",
  };
}
export function selectDay(trip, now = new Date()) {
  if (!trip?.days?.length) return null;
  const today = dateKey(now, trip.timeZone);
  const exact = trip.days.find((day) => day.date === today);
  if (exact) return exact;
  if (trip.startDate && today < trip.startDate) return trip.days[0];
  if (trip.endDate && today > trip.endDate) return trip.days.at(-1);
  return null;
}
export function getTripDayNumber(trip, date) {
  const start = dateKey(trip?.startDate),
    target = dateKey(date);
  if (
    !start ||
    !target ||
    target < start ||
    (trip?.endDate && target > trip.endDate)
  )
    return null;
  return (
    Math.round(
      (new Date(target + "T12:00:00Z") - new Date(start + "T12:00:00Z")) /
        86400000,
    ) + 1
  );
}
export function mergeLocalVisits(fresh, cached) {
  const visits = new Map(
    (cached?.days ?? [])
      .flatMap((day) => day.activities)
      .map((activity) => [activity.id, activity.visitedAtByParticipant]),
  );
  return {
    ...fresh,
    days: fresh.days.map((day) => ({
      ...day,
      activities: day.activities.map((activity) => ({
        ...activity,
        visitedAtByParticipant:
          visits.get(activity.id) ?? activity.visitedAtByParticipant,
      })),
    })),
  };
}
export function rememberTripVisits(trip, previous = {}) {
  const records = { ...previous };
  for (const activity of (trip?.days ?? []).flatMap((day) => day.activities)) {
    if (!Object.hasOwn(records, activity.id) && Object.keys(activity.visitedAtByParticipant ?? {}).length)
      records[activity.id] = { ...activity.visitedAtByParticipant };
  }
  return records;
}
export function withTripVisits(trip, records = {}) {
  if (!trip) return null;
  let changed = false;
  const days = trip.days.map((day) => {
    let dayChanged = false;
    const activities = day.activities.map((activity) => {
      const visits = records?.[activity.id];
      if (!Object.hasOwn(records ?? {}, activity.id) || !visits || typeof visits !== "object" || Array.isArray(visits)) return activity;
      const previous = activity.visitedAtByParticipant ?? {};
      if (Object.keys(previous).length === Object.keys(visits).length && Object.keys(visits).every((id) => previous[id] === visits[id])) return activity;
      dayChanged = true;
      return { ...activity, visitedAtByParticipant: { ...visits } };
    });
    if (!dayChanged) return day;
    changed = true;
    return { ...day, activities };
  });
  return changed ? { ...trip, days } : trip;
}
export function layoutActivities(activities) {
  const events = sortActivities(activities).filter((event) =>
    Number.isFinite(timeMinutes(event.startTime)),
  );
  const result = [];
  let cluster = [],
    lastEnd = -1;
  const flush = () => {
    const ends = [],
      placements = [];
    for (const event of cluster) {
      const start = timeMinutes(event.startTime),
        end = timeMinutes(event.endTime) || start + 30;
      let lane = ends.findIndex((value) => value <= start);
      if (lane < 0) lane = ends.length;
      ends[lane] = end;
      placements.push({ id: event.id, lane });
    }
    placements.forEach((placement) =>
      result.push({ ...placement, laneCount: ends.length }),
    );
  };
  for (const event of events) {
    const start = timeMinutes(event.startTime),
      end = timeMinutes(event.endTime) || start + 30;
    if (cluster.length && start >= lastEnd) {
      flush();
      cluster = [];
      lastEnd = -1;
    }
    cluster.push(event);
    lastEnd = Math.max(lastEnd, end);
  }
  flush();
  return result;
}
export function selectCurrentEvents(
  day,
  now = new Date(),
  timeZone = "Asia/Tokyo",
  participantId,
) {
  const relevant = sortActivities(day?.activities ?? []).filter(
    (x) => !participantId || x.participantIds.includes(participantId),
  );
  const today = dateKey(now, timeZone);
  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(now);
  const minute = timeMinutes(time);
  if (day?.date && today < day.date)
    return { previous: [], current: [], next: relevant.slice(0, 1) };
  if (day?.date && today > day.date)
    return { previous: relevant.slice(-1), current: [], next: [] };
  return {
    previous: relevant
      .filter((x) => timeMinutes(x.endTime || x.startTime) <= minute)
      .slice(-1),
    current: relevant.filter(
      (x) =>
        timeMinutes(x.startTime) <= minute && timeMinutes(x.endTime) > minute,
    ),
    next: relevant.filter((x) => timeMinutes(x.startTime) > minute).slice(0, 1),
  };
}
export const filterActivities = (activities, type) =>
  !type || type === "all"
    ? activities
    : activities.filter((x) => x.type === type);
export function validateActivity(draft, day, editingId) {
  const errors = {};
  if (!draft.title?.trim()) errors.title = "일정명을 입력해 주세요.";
  const start = timeMinutes(draft.startTime),
    end = timeMinutes(draft.endTime);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start)
    errors.time = "종료 시간은 시작 시간보다 늦어야 해요.";
  if (!draft.participantIds?.length)
    errors.participants = "참여자를 한 명 이상 선택해 주세요.";
  if (
    (day?.activities ?? []).some(
      (x) =>
        x.id !== editingId &&
        x.participantIds.some((id) => draft.participantIds?.includes(id)) &&
        start < timeMinutes(x.endTime) &&
        end > timeMinutes(x.startTime),
    )
  )
    errors.time = "같은 참여자의 일정 시간이 겹쳐요.";
  if (
    !Number.isFinite(Number(draft.estimatedCost ?? 0)) ||
    Number(draft.estimatedCost ?? 0) < 0
  )
    errors.cost = "예산은 0 이상의 숫자로 입력해 주세요.";
  return { valid: Object.keys(errors).length === 0, errors };
}
export function getVisitProgress(day, participantId) {
  const activities = (day?.activities ?? []).filter((x) =>
    x.participantIds.includes(participantId),
  );
  return {
    visited: activities.filter((x) => x.visitedAtByParticipant?.[participantId])
      .length,
    total: activities.length,
  };
}
export function buildMapData(
  activities,
  participants = [],
  { type = null, participantId } = {},
) {
  const ordered = sortActivities(activities);
  const markers = ordered
    .map((activity, index) => ({
      ...activity,
      number: index + 1,
      visited: Boolean(activity.visitedAtByParticipant?.[participantId]),
    }))
    .filter((x) => locationOf(x.location));
  const segments = new Map();
  for (const person of participants) {
    const path = ordered.filter((x) => x.participantIds.includes(person.id));
    for (let i = 1; i < path.length; i++) {
      const from = path[i - 1],
        to = path[i];
      if (!locationOf(from.location) || !locationOf(to.location)) continue;
      const key = from.id + ">" + to.id;
      const existing = segments.get(key);
      if (existing) existing.participantIds.push(person.id);
      else
        segments.set(key, {
          id: key,
          from: from.id,
          to: to.id,
          points: [from.location, to.location],
          type:
            from.type === "separate" || to.type === "separate"
              ? "separate"
              : "common",
          groupId: to.type === "separate" ? to.groupId : from.groupId,
          participantIds: [person.id],
        });
    }
  }
  const meetingIds = [];
  for (let i = 1; i < ordered.length; i++) {
    const current = ordered[i],
      previous = ordered[i - 1];
    if (
      current.type !== "separate" &&
      previous.type === "separate" &&
      locationOf(current.location)
    )
      meetingIds.push(current.id);
  }
  const visible = filterActivities(markers, type),
    ids = new Set(visible.map((x) => x.id));
  return {
    markers: visible,
    segments: [...segments.values()].filter(
      (segment) => ids.has(segment.from) && ids.has(segment.to),
    ),
    meetingIds: [...new Set(meetingIds)].filter((id) => ids.has(id)),
    missingCount: filterActivities(ordered, type).length - visible.length,
  };
}
