import { QUIZ_SCHEMA, parsePreferenceSelections } from './itineraryAdapter.js';

const questions = QUIZ_SCHEMA.map(q => ['', q.options.map(option => option.label)]);
// Additional labels accepted by the existing backend's legacy quiz mapper.
const legacyAliases = {
  Q_PLACE: { '풍경명소': 'SCENIC_VIEW' },
  Q_TIME: { '풍경열차탐방': 'SCENIC_TRAIN' },
  Q_FOOD: { '로컬음식': 'LOCAL_FOOD', '시장먹거리': 'MARKET_FOOD' },
  Q_EVENING: { '전통주점': 'LOCAL_PUB', '로컬식당': 'LOCAL_RESTAURANT' },
  Q_ACCOMMODATION: { '캡슐호텔': 'CAPSULE_HOTEL' },
  Q_EXPERIENCE: { '공예만들기': 'CRAFT_MAKING', '익스트림스포츠': 'EXTREME_SPORTS', '농촌체험': 'RURAL_EXPERIENCE' },
  Q_RELAXATION: { '명상·요가': 'MEDITATION_YOGA', '테마파크': 'THEME_PARK' },
};

export function preferenceProgress(profile) {
  const answers = Array.isArray(profile?.profile_data?.answers) ? profile.profile_data.answers : [];
  const normalized = [], invalid = new Set(), seen = new Set();
  for (const answer of answers) {
    const key = typeof answer?.question_key === 'string' ? answer.question_key.trim().toUpperCase() : '';
    const index = QUIZ_SCHEMA.findIndex(q => q.questionKey === key || q.legacyKey.toUpperCase() === key);
    if (index < 0) { invalid.add(0); continue; }
    const schema = QUIZ_SCHEMA[index];
    if (seen.has(index)) invalid.add(index);
    seen.add(index);
    if (!Array.isArray(answer.selected_option_keys)) { invalid.add(index); continue; }
    const choices = [];
    for (const raw of answer.selected_option_keys) {
      const value = typeof raw === 'string' ? raw.trim() : '';
      const choice = schema.options.find(o => o.key === value.toUpperCase() || o.label === value)?.key
        ?? legacyAliases[schema.questionKey]?.[value];
      if (choice) choices.push(choice); else invalid.add(index);
    }
    normalized.push({ question_key: schema.questionKey, selected_option_keys: choices });
  }
  const selections = parsePreferenceSelections({ answers: normalized }, questions);
  const firstMissingStep = QUIZ_SCHEMA.findIndex((_, index) => invalid.has(index) || !selections[index]?.length);
  return { complete: firstMissingStep < 0, firstMissingStep: Math.max(0, firstMissingStep), selections };
}

export function isTripOwner(trip, userId) {
  return Boolean(userId && trip?.members?.some(m => m && String(m.user_id) === String(userId)
    && m.role === 'OWNER' && (!m.status || m.status === 'ACTIVE')));
}

export function generationReadiness({ trip, profile, invitations = [], userId }) {
  const progress = preferenceProgress(profile);
  if (!progress.complete) return { ready: false, code: 'PREFERENCE_REQUIRED', message: '사진 퀴즈의 모든 질문에 답한 뒤 일정을 만들어 주세요.', progress };
  const members = (Array.isArray(trip?.members) ? trip.members : []).filter(m => m && (!m.status || m.status === 'ACTIVE'));
  if (!userId || !members.some(m => String(m.user_id) === String(userId))) {
    return { ready: false, code: 'MEMBERSHIP_CHANGED', message: '현재 여행의 참여 정보를 다시 확인해 주세요.' };
  }
  if (members.some(m => m.has_preference !== true)) {
    return { ready: false, code: 'MEMBERS_NOT_READY', message: '동행자 모두의 취향 조사가 끝난 뒤 일정을 만들 수 있어요.' };
  }
  if (!Array.isArray(invitations)) return { ready: false, code: 'INVITATIONS_UNAVAILABLE', message: '초대 현황을 다시 불러와 주세요.' };
  if (invitations.some(inv => inv?.status === 'PENDING')) {
    return { ready: false, code: 'INVITATIONS_PENDING', message: '초대한 동행자의 참여와 취향 조사를 기다려 주세요.' };
  }
  return { ready: true, memberCount: members.length, isOwner: isTripOwner(trip, userId) };
}
