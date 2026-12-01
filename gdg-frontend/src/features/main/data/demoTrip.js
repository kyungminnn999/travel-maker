import { normalizeTrip, dateKey, addDays } from "../model/trip.js";
import { localPlaces } from "./localPlaces.js";

export const demoProfile = {
  id: "me",
  name: "여행자",
  photo: "",
  defaultPhoto: "",
  preferenceTitle: "골목 속 맛집을 찾는 여행자",
  tags: ["로컬 맛집", "골목 산책", "여유로운 일정"],
  quizSelections: {},
};
export function createDemoTrip(now = new Date()) {
  const start = dateKey(now);
  const people = [
    { id: "me", name: "나" },
    { id: "minji", name: "민지", interests: "로컬 맛집 · 산책" },
    { id: "jun", name: "준", interests: "문화 체험 · 쇼핑" },
  ];
  const make = (
    id,
    time,
    endTime,
    placeId,
    title,
    type = "common",
    extra = {},
  ) => {
    const p = localPlaces.find((x) => x.id === placeId);
    return {
      id,
      time,
      endTime,
      title,
      type,
      place: p
        ? {
            id: p.id,
            name: p.title,
            latitude: p.location.lat,
            longitude: p.location.lng,
          }
        : null,
      image: p?.image,
      description: p?.description,
      recommendationReason:
        type === "alternate"
          ? "이번에는 준님의 취향을 따라 모두 함께 둘러봐요."
          : "동행자들의 취향과 하루의 흐름을 고려한 일정이에요.",
      ...extra,
    };
  };
  const split = (id, time, endTime, first, second) => ({
    id,
    time,
    endTime,
    type: "separate",
    title: "각자의 취향을 즐기는 시간",
    split: [
      {
        ...make(
          id + "a",
          time,
          endTime,
          first,
          localPlaces.find((x) => x.id === first).title,
        ),
        participant_ids: ["me", "minji"],
      },
      {
        ...make(
          id + "b",
          time,
          endTime,
          second,
          localPlaces.find((x) => x.id === second).title,
        ),
        participant_ids: ["jun"],
      },
    ],
  });
  const itinerary = {
    id: "demo-itinerary",
    city: "도쿄",
    title: "도쿄 여행",
    days: [
      {
        id: "demo-day-1",
        date: start,
        title: "우에노에서 만나는 취향",
        schedule: [
          make("ueno", "10:00", "11:30", "ueno-park", "우에노 공원 산책"),
          make("lunch", "12:00", "13:00", "ameyoko", "아메요코에서 점심"),
          split("afternoon", "14:00", "15:30", "kappabashi", "sumida-park"),
          make(
            "reunion",
            "16:00",
            "17:00",
            "sensoji",
            "센소지에서 다시 만나요",
          ),
          make(
            "night",
            "18:00",
            "19:00",
            "skytree",
            "스카이트리 야경",
            "alternate",
            { pickedBy: ["jun"] },
          ),
        ],
      },
      {
        id: "demo-day-2",
        date: addDays(start, 1),
        title: "도심 속 여유와 새로운 발견",
        schedule: [
          make("garden", "10:00", "11:30", "shinjuku-gyoen", "신주쿠 교엔"),
          make(
            "cafe",
            "12:00",
            "13:00",
            "kuramae",
            "구라마에 카페 투어",
            "alternate",
            { pickedBy: ["me"] },
          ),
          make("ginza", "15:00", "17:00", "ginza", "긴자 골목 둘러보기"),
          make(
            "tower",
            "18:00",
            "19:30",
            "tokyo-tower",
            "도쿄 타워에서 하루 마무리",
          ),
        ],
      },
      {
        id: "demo-day-3",
        date: addDays(start, 2),
        title: "우리만의 마지막 도쿄",
        schedule: [
          make("market", "10:00", "11:30", "nakamise", "나카미세 거리"),
          split("last-split", "13:00", "14:30", "kuramae", "ginza"),
          make(
            "last-meet",
            "16:00",
            "17:00",
            "shibuya-crossing",
            "시부야에서 함께 마무리",
          ),
        ],
      },
    ],
  };
  return normalizeTrip(
    {
      itinerary,
      trip: { id: "demo-tokyo-trip", title: "도쿄 여행" },
      dates: { start, end: addDays(start, 2) },
      participants: people,
      user: demoProfile,
      source: "demo",
      travelDetails: {
        companion: "친구",
        transport: "대중교통",
        budget: "50만원-100만원",
        tempo: "여유롭게",
      },
    },
    () => crypto.randomUUID(),
  );
}
