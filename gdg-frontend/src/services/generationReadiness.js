import { QUIZ_SCHEMA, parsePreferenceSelections } from './itineraryAdapter.js';

const questions = QUIZ_SCHEMA.map(q => ['', q.options.map(option => option.label)]);

export function preferenceProgress(profile) {
  let selections = {};
  try { selections = parsePreferenceSelections(profile?.profile_data, questions); } catch { /* Invalid saved answers must be completed again. */ }
  const firstMissingStep = QUIZ_SCHEMA.findIndex((_, index) => !selections[index]?.length);
  return { complete: firstMissingStep < 0, firstMissingStep: Math.max(0, firstMissingStep), selections };
}

export function generationReadiness({ trip, profile, invitations = [], userId }) {
  const progress = preferenceProgress(profile);
  if (!progress.complete) {
    return { ready: false, code: 'PREFERENCE_REQUIRED', message: '사진 퀴즈의 모든 질문에 답한 뒤 일정을 만들어 주세요.', progress };
  }
  const members = (Array.isArray(trip?.members) ? trip.members : []).filter(m => m && (!m.status || m.status === 'ACTIVE'));
  if (!userId || !members.some(m => String(m.user_id) === String(userId))) {
    return { ready: false, code: 'MEMBERSHIP_CHANGED', message: '현재 여행의 참여 정보를 다시 확인해 주세요.' };
  }
  if (members.some(m => m.has_preference !== true)) {
    return { ready: false, code: 'MEMBERS_NOT_READY', message: '동행자 모두의 취향 조사가 끝난 뒤 일정을 만들 수 있어요.' };
  }
  if (invitations.some(inv => inv?.status === 'PENDING')) {
    return { ready: false, code: 'INVITATIONS_PENDING', message: '초대한 동행자의 참여와 취향 조사를 기다려 주세요.' };
  }
  return { ready: true, memberCount: members.length };
}
