import test from "node:test";
import assert from "node:assert/strict";
import {
  buildPreferenceAnswers,
  parsePreferenceSelections,
  extractPreferenceTags,
} from "./itineraryAdapter.js";

const questions = [
  ["여행지", ["산", "캠핑", "바다", "도심"]],
  ["장소", ["랜드마크", "유적지", "자연경관", "섬"]],
  ["시간", ["전시관람", "트레킹·등산", "촬영지 탐방", "야경"]],
  ["먹거리", ["로컬 음식", "파인다이닝", "카페 투어", "시장 먹거리"]],
  ["저녁", ["로컬 술집", "와인바", "로컬 식당", "야시장"]],
  ["숙소", ["캠핑장", "호텔·리조트", "게스트하우스", "가성비 숙소"]],
  ["경험", ["지역 축제", "공예 만들기", "익스트림 스포츠", "농촌 체험"]],
  ["자유시간", ["쇼핑", "공연 관람", "물놀이", "골목 산책"]],
  ["휴식", ["명상·리트릿", "온천·스파", "동물 교감", "놀이시설"]],
];
const selected = {
  0: [0, 1, 2, 3], 1: [0, 1, 2, 3], 2: [0, 1, 2, 3],
  3: [0, 1, 2, 3], 4: [0, 1, 2, 3], 5: [0, 1, 2, 3],
  6: [0, 1, 2, 3], 7: [0, 1, 2, 3], 8: [0, 1, 2, 3],
};

const serverAnswers = [
    { question_key: "Q_DESTINATION", selected_option_keys: ["MOUNTAIN", "CAMPING", "SEA", "CITY"] },
    { question_key: "Q_PLACE", selected_option_keys: ["LANDMARK", "HISTORIC_SITE", "SCENIC_VIEW", "ISLAND"] },
    { question_key: "Q_TIME", selected_option_keys: ["EXHIBITION", "TREKKING", "SCENIC_TRAIN", "NIGHT_VIEW"] },
    { question_key: "Q_FOOD", selected_option_keys: ["LOCAL_FOOD", "FINE_DINING", "CAFE_TOUR", "MARKET_FOOD"] },
    { question_key: "Q_EVENING", selected_option_keys: ["LOCAL_PUB", "WINE_BAR", "LOCAL_RESTAURANT", "NIGHT_MARKET"] },
    { question_key: "Q_ACCOMMODATION", selected_option_keys: ["CAMPGROUND", "HOTEL_RESORT", "GUESTHOUSE", "CAPSULE_HOTEL"] },
    { question_key: "Q_EXPERIENCE", selected_option_keys: ["LOCAL_FESTIVAL", "CRAFT_MAKING", "EXTREME_SPORTS", "RURAL_EXPERIENCE"] },
    { question_key: "Q_FREE_TIME", selected_option_keys: ["SHOPPING", "PERFORMANCE", "WATER_PLAY", "ALLEY_WALK"] },
    { question_key: "Q_RELAXATION", selected_option_keys: ["MEDITATION_YOGA", "HOT_SPRING_SPA", "ANIMAL_INTERACTION", "THEME_PARK"] },
];

test("all 36 displayed quiz choices are serialized using the v1.0 API keys", () => {
  assert.deepEqual(buildPreferenceAnswers(selected, questions), serverAnswers);
});

test("saved English responses restore every selected image when retaking the quiz", () => {
  const saved = { answers: serverAnswers };
  assert.deepEqual(parsePreferenceSelections(saved, questions), selected);
});

test("legacy labels and English option keys both restore without duplicate choices", () => {
  assert.deepEqual(parsePreferenceSelections({ answers: [
    { question_key: "q1", selected_option_keys: ["산", "city", "CITY", "unknown"] },
    { question_key: "q_food", selected_option_keys: ["CAFE_TOUR", "로컬 음식"] },
    { question_key: "unknown", selected_option_keys: ["MOUNTAIN"] },
  ] }, questions), { 0: [0, 3], 3: [2, 0] });
});

test("English preference tags become readable Korean labels without duplicates", () => {
  assert.deepEqual(extractPreferenceTags({ profile_data: {
    selected_tags: [" LOCAL_FOOD ", "로컬 음식", "alley_walk", "  ", null, "새로운 취향"],
  } }), ["로컬 음식", "골목 산책", "새로운 취향"]);
});
