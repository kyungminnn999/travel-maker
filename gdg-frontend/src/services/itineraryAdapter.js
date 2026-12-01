import { quizPhoto, resolvePhotoSource } from "../data/travelPhotos.js";

const asset = (name) => name.startsWith("quiz-")
  ? quizPhoto(name.slice(5))
  : `${import.meta.env?.BASE_URL ?? "/"}assets/${name}.png`;

export const QUIZ_SCHEMA = [
  {
    questionKey: "Q_DESTINATION",
    legacyKey: "q1",
    options: [
      { key: "MOUNTAIN", label: "산" },
      { key: "CAMPING", label: "캠핑" },
      { key: "SEA", label: "바다" },
      { key: "CITY", label: "도심" },
    ],
  },
  {
    questionKey: "Q_PLACE",
    legacyKey: "q2",
    options: [
      { key: "LANDMARK", label: "랜드마크" },
      { key: "HISTORIC_SITE", label: "유적지" },
      { key: "SCENIC_VIEW", label: "자연경관" },
      { key: "ISLAND", label: "섬" },
    ],
  },
  {
    questionKey: "Q_TIME",
    legacyKey: "q3",
    options: [
      { key: "EXHIBITION", label: "전시관람" },
      { key: "TREKKING", label: "트레킹·등산" },
      { key: "SCENIC_TRAIN", label: "촬영지 탐방" },
      { key: "NIGHT_VIEW", label: "야경" },
    ],
  },
  {
    questionKey: "Q_FOOD",
    legacyKey: "q4",
    options: [
      { key: "LOCAL_FOOD", label: "로컬 음식" },
      { key: "FINE_DINING", label: "파인다이닝" },
      { key: "CAFE_TOUR", label: "카페 투어" },
      { key: "MARKET_FOOD", label: "시장 먹거리" },
    ],
  },
  {
    questionKey: "Q_EVENING",
    legacyKey: "q5",
    options: [
      { key: "LOCAL_PUB", label: "로컬 술집" },
      { key: "WINE_BAR", label: "와인바" },
      { key: "LOCAL_RESTAURANT", label: "로컬 식당" },
      { key: "NIGHT_MARKET", label: "야시장" },
    ],
  },
  {
    questionKey: "Q_ACCOMMODATION",
    legacyKey: "q6",
    options: [
      { key: "CAMPGROUND", label: "캠핑장" },
      { key: "HOTEL_RESORT", label: "호텔·리조트" },
      { key: "GUESTHOUSE", label: "게스트하우스" },
      { key: "CAPSULE_HOTEL", label: "가성비 숙소" },
    ],
  },
  {
    questionKey: "Q_EXPERIENCE",
    legacyKey: "q7",
    options: [
      { key: "LOCAL_FESTIVAL", label: "지역 축제" },
      { key: "CRAFT_MAKING", label: "공예 만들기" },
      { key: "EXTREME_SPORTS", label: "익스트림 스포츠" },
      { key: "RURAL_EXPERIENCE", label: "농촌 체험" },
    ],
  },
  {
    questionKey: "Q_FREE_TIME",
    legacyKey: "q8",
    options: [
      { key: "SHOPPING", label: "쇼핑" },
      { key: "PERFORMANCE", label: "공연 관람" },
      { key: "WATER_PLAY", label: "물놀이" },
      { key: "ALLEY_WALK", label: "골목 산책" },
    ],
  },
  {
    questionKey: "Q_RELAXATION",
    legacyKey: "q9",
    options: [
      { key: "MEDITATION_YOGA", label: "명상·리트릿" },
      { key: "HOT_SPRING_SPA", label: "온천·스파" },
      { key: "ANIMAL_INTERACTION", label: "동물 교감" },
      { key: "THEME_PARK", label: "놀이시설" },
    ],
  },
];

export const QUIZ_QUESTION_KEYS = QUIZ_SCHEMA.map((item) => item.questionKey);

const OPTION_LABEL_BY_KEY = new Map(
  QUIZ_SCHEMA.flatMap((question) =>
    question.options.map((option) => [option.key, option.label]),
  ),
);

const BUDGET_AMOUNT_BY_LABEL = {
  "50만원 이하": 500_000,
  "50만원-100만원": 1_000_000,
  "100만원-200만원": 2_000_000,
  "200만원-300만원": 3_000_000,
  "300만원 이상": 4_000_000,
};

const ASSET_BY_KEYWORD = [
  { keywords: ["사찰", "신사", "유적", "성", "전통", "heritage", "shrine", "temple"], image: "quiz-heritage" },
  { keywords: ["라멘", "스시", "맛집", "식당", "점심", "저녁", "음식", "food", "restaurant"], image: "quiz-local-food" },
  { keywords: ["카페", "디저트", "커피", "베이커리", "cafe", "bakery"], image: "quiz-cafe" },
  { keywords: ["시장", "몬자", "야시장", "먹거리", "market"], image: "quiz-market-food" },
  { keywords: ["술집", "이자카야", "바", "bar", "pub"], image: "quiz-local-pub" },
  { keywords: ["와인", "파인다이닝", "다이닝", "dining"], image: "quiz-fine-dining" },
  { keywords: ["쇼핑", "상점", "백화점", "거리", "도구", "shopping"], image: "quiz-shopping" },
  { keywords: ["공원", "정원", "자연", "산책", "강", "숲", "park", "nature"], image: "quiz-nature" },
  { keywords: ["산", "트레킹", "등산", "mountain"], image: "quiz-mountain" },
  { keywords: ["바다", "해변", "해안", "beach"], image: "quiz-beach" },
  { keywords: ["온천", "스파", "휴식", "spa", "onsen"], image: "quiz-hot-spring" },
  { keywords: ["박물관", "미술관", "전시", "museum", "exhibition"], image: "quiz-exhibition" },
  { keywords: ["야경", "전망대", "타워", "다리", "night", "tower", "landmark", "명소"], image: "quiz-landmark" },
  { keywords: ["호텔", "숙소", "리조트", "체크인", "hotel"], image: "quiz-hotel" },
  { keywords: ["놀이", "테마파크", "유원지", "amusement"], image: "quiz-amusement" },
];

export function resolvePlaceImage(place, title = "") {
  if (typeof place?.image_url === "string" && place.image_url.trim()) {
    return resolvePhotoSource(place.image_url);
  }
  const sourceText = `${place?.category ?? ""} ${place?.name ?? ""} ${title}`.toLowerCase();
  const matched = ASSET_BY_KEYWORD.find((entry) =>
    entry.keywords.some((keyword) => sourceText.includes(keyword)),
  );
  return asset(matched ? matched.image : "quiz-landmark");
}

export function formatLocalDate(date) {
  if (!date) return null;
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseLocalDate(dateString) {
  if (!dateString) return null;
  const parts = String(dateString).split("-").map(Number);
  if (parts.length !== 3 || parts.some((part) => !Number.isFinite(part))) {
    return null;
  }
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

export function budgetLabelToAmount(label) {
  return BUDGET_AMOUNT_BY_LABEL[label] ?? 1_000_000;
}

export function buildPreferenceAnswers(quizSelections, quizQuestions) {
  return quizQuestions
    .map(([, options], stepIndex) => {
      const schema = QUIZ_SCHEMA[stepIndex];
      const selectedIndices = quizSelections?.[stepIndex] ?? [];
      const selectedOptionKeys = selectedIndices
        .map((optionIndex) => schema?.options?.[optionIndex]?.key ?? options[optionIndex])
        .filter(Boolean);
      return {
        question_key: schema?.questionKey ?? `Q_${stepIndex + 1}`,
        selected_option_keys: selectedOptionKeys,
      };
    })
    .filter((entry) => entry.selected_option_keys.length > 0);
}

export function parsePreferenceSelections(profileData, quizQuestions) {
  const answers = profileData?.answers;
  if (!Array.isArray(answers)) {
    return {};
  }

  const selections = {};
  for (const answer of answers) {
    const rawKey = String(answer?.question_key ?? "").trim();
    const upperKey = rawKey.toUpperCase();
    const questionIndex = QUIZ_SCHEMA.findIndex(
      (item) => item.questionKey === upperKey || item.legacyKey.toUpperCase() === upperKey,
    );
    if (questionIndex < 0 || !quizQuestions[questionIndex]) {
      continue;
    }

    const schemaOptions = QUIZ_SCHEMA[questionIndex].options;
    const [, fallbackLabels] = quizQuestions[questionIndex];
    const indices = (answer.selected_option_keys ?? [])
      .map((rawOption) => {
        const normalized = String(rawOption ?? "").trim();
        const byKey = schemaOptions.findIndex((opt) => opt.key === normalized.toUpperCase());
        if (byKey >= 0) return byKey;
        const bySchemaLabel = schemaOptions.findIndex((opt) => opt.label === normalized);
        if (bySchemaLabel >= 0) return bySchemaLabel;
        return fallbackLabels.indexOf(normalized);
      })
      .filter((index) => index >= 0);

    if (indices.length > 0) {
      selections[questionIndex] = [...new Set(indices)];
    }
  }
  return selections;
}

export function extractPreferenceTags(preferenceProfile) {
  const rawTags = preferenceProfile?.profile_data?.selected_tags;
  if (!Array.isArray(rawTags)) {
    return [];
  }
  const labels = rawTags
    .filter((tag) => typeof tag === "string" && tag.trim().length > 0)
    .map((tag) => OPTION_LABEL_BY_KEY.get(tag.trim().toUpperCase()) ?? tag.trim());
  return [...new Set(labels)];
}

export function derivePreferenceTitle(tags) {
  if (!tags || tags.length === 0) {
    return "나만의 여행 스타일을 찾는 여행자";
  }
  const topTags = tags.slice(0, 2).join(" · ");
  return `${topTags}을(를) 즐기는 여행자`;
}

function buildMemberLookup(members = [], currentUserId = null) {
  const nameByUserId = new Map();
  const displayNames = [];

  for (const member of members) {
    const id = member.user_id ? String(member.user_id) : "";
    const isMe = Boolean(currentUserId && id === String(currentUserId));
    const label = isMe ? "나" : member.nickname || "동행자";
    if (id) {
      nameByUserId.set(id, label);
    }
    displayNames.push(label);
  }

  return { nameByUserId, displayNames };
}

function formatParticipantList(participantIds, nameByUserId, fallbackNames) {
  if (!Array.isArray(participantIds) || participantIds.length === 0) {
    return fallbackNames.length > 0 ? fallbackNames.join(" · ") : "나";
  }
  const labels = participantIds.map((id) => nameByUserId.get(String(id)) ?? "동행자");
  return [...new Set(labels)].join(" · ");
}

function normalizeMode(item) {
  if (Array.isArray(item.separate) && item.separate.length > 0) {
    return "separate";
  }
  const raw = String(item.mode ?? "").toLowerCase();
  if (raw === "separate" || raw === "alternate" || raw === "common") {
    return raw;
  }
  return "common";
}

function projectDayMap(items, nameByUserId) {
  const geoPoints = [];

  for (const item of items) {
    const place = item.place;
    if (
      place &&
      Number.isFinite(place.latitude) &&
      Number.isFinite(place.longitude)
    ) {
      geoPoints.push({
        id: place.id ?? `item-${item.id}`,
        label: place.name || item.title,
        lat: place.latitude,
        lng: place.longitude,
        mode: item.type,
        branchKey: "main",
      });
    }

    if (Array.isArray(item.split)) {
      item.split.forEach((branch, branchIdx) => {
        const bp = branch.place;
        if (bp && Number.isFinite(bp.latitude) && Number.isFinite(bp.longitude)) {
          geoPoints.push({
            id: bp.id ?? `branch-${item.id}-${branchIdx}`,
            label: bp.name || branch.title,
            lat: bp.latitude,
            lng: bp.longitude,
            mode: "separate",
            branchKey: `branch-${branchIdx}`,
            branchLabel: branch.label,
          });
        }
      });
    }
  }

  if (geoPoints.length === 0) {
    return {
      markers: [],
      routes: [],
      meetingPoint: null,
    };
  }

  const lats = geoPoints.map((point) => point.lat);
  const lngs = geoPoints.map((point) => point.lng);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  const latSpan = maxLat - minLat;
  const lngSpan = maxLng - minLng;

  const project = (lat, lng) => {
    const x = lngSpan === 0 ? 50 : 16 + ((lng - minLng) / lngSpan) * 68;
    const y = latSpan === 0 ? 50 : 84 - ((lat - minLat) / latSpan) * 68;
    return {
      x: Math.round(x * 10) / 10,
      y: Math.round(y * 10) / 10,
    };
  };

  const uniqueMarkers = [];
  const seenMarkerKeys = new Set();

  for (const point of geoPoints) {
    const projected = project(point.lat, point.lng);
    const dedupeKey = `${point.label}-${projected.x}-${projected.y}`;
    if (!seenMarkerKeys.has(dedupeKey)) {
      seenMarkerKeys.add(dedupeKey);
      uniqueMarkers.push({
        id: point.id,
        label: point.label,
        x: projected.x,
        y: projected.y,
        branchKey: point.branchKey,
      });
    }
  }

  const mainPoints = geoPoints
    .filter((point) => point.branchKey === "main")
    .map((point) => {
      const { x, y } = project(point.lat, point.lng);
      return `${x},${y}`;
    });

  const routes = [];
  if (mainPoints.length >= 2) {
    routes.push({
      id: "main-route",
      label: "함께 이동 경로",
      type: "solid",
      points: mainPoints.join(" "),
    });
  }

  const branchGroups = new Map();
  for (const point of geoPoints) {
    if (point.branchKey !== "main") {
      if (!branchGroups.has(point.branchKey)) {
        branchGroups.set(point.branchKey, { label: point.branchLabel, points: [] });
      }
      const { x, y } = project(point.lat, point.lng);
      branchGroups.get(point.branchKey).points.push(`${x},${y}`);
    }
  }

  let branchOrder = 0;
  for (const [key, group] of branchGroups.entries()) {
    const anchor = mainPoints[0];
    const pts = anchor ? [anchor, ...group.points] : group.points;
    if (pts.length >= 2) {
      routes.push({
        id: key,
        label: `${group.label || `분리 경로 ${branchOrder + 1}`} 경로`,
        type: "dashed",
        points: pts.join(" "),
      });
      branchOrder++;
    }
  }

  if (routes.length === 0 && uniqueMarkers.length >= 2) {
    routes.push({
      id: "all-route",
      label: `${Array.from(nameByUserId.values()).join(" · ") || "여행"} 경로`,
      type: "solid",
      points: uniqueMarkers.map((m) => `${m.x},${m.y}`).join(" "),
    });
  }

  const lastMain = geoPoints.filter((p) => p.branchKey === "main").at(-1) ?? geoPoints.at(-1);
  const projectedMeeting = project(lastMain.lat, lastMain.lng);

  return {
    markers: uniqueMarkers,
    routes,
    meetingPoint: {
      x: projectedMeeting.x,
      y: projectedMeeting.y,
      label: lastMain.label || "다시 만나는 장소",
    },
  };
}

export function adaptItineraryDetail(detail, trip = null, members = [], currentUserId = null) {
  if (!detail) {
    return null;
  }

  const { nameByUserId, displayNames } = buildMemberLookup(members, currentUserId);
  const allCompanionsLabel = displayNames.length > 0 ? displayNames.join(" · ") : "나";

  const days = (detail.days ?? []).filter(day=>day && typeof day==="object").map((day) => {
    const sortedItems = [...(day.items ?? [])].filter(item=>item && typeof item==="object").sort(
      (first, second) => (first.display_order ?? 0) - (second.display_order ?? 0),
    );

    const schedule = sortedItems.map((item) => {
      const mode = normalizeMode(item);
      const time = item.start_time ?? "09:00";
      const endTime = item.end_time ?? time;
      const image = resolvePlaceImage(item.place, item.title);

      const split = Array.isArray(item.separate) && item.separate.length > 0
        ? item.separate.filter(branch=>branch && typeof branch==="object").map((branch, branchIdx) => ({
            label: formatParticipantList(branch.participant_ids, nameByUserId, [
              `그룹 ${branchIdx + 1}`,
            ]),
            title: branch.title || branch.place?.name || "개별 일정",
            image: resolvePlaceImage(branch.place, branch.title),
            description: branch.description || branch.recommendation_reason || "",
            recommendationReason: branch.recommendation_reason ?? "",
            place: branch.place ?? null,
          }))
        : undefined;

      const companions =
        Array.isArray(item.picked_by) && item.picked_by.length > 0
          ? formatParticipantList(item.picked_by, nameByUserId, displayNames)
          : allCompanionsLabel;

      return {
        id: item.item_id,
        displayOrder: item.display_order ?? 1,
        time,
        endTime,
        title: item.title,
        description: item.description ?? "",
        recommendationReason: item.recommendation_reason ?? "",
        estimatedCost: item.estimated_cost ?? 0,
        type: mode,
        place: item.place ?? null,
        image,
        companions,
        split,
      };
    });

    const dayImages = [0, 1, 2].map((index) => {
      const target = schedule[index];
      if (!target) return null;
      return target.image ?? target.split?.[0]?.image ?? null;
    });

    return {
      id: day.day_id,
      dayNumber: day.day_number,
      date: day.date,
      title: day.title || `${day.day_number}일차`,
      images: dayImages,
      map: projectDayMap(schedule, nameByUserId),
      schedule,
    };
  });

  return {
    sourceDetail: detail,
    itineraryId: detail.itinerary_id,
    version: detail.version,
    title: detail.title,
    status: detail.status,
    destination: trip?.destination ?? "일본",
    city: trip?.destination ?? "일본",
    days,
  };
}
