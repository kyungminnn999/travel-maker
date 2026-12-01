const choices = {
  companion: ['혼자', '연인', '가족', '친구', '동료'],
  transport: ['대중교통', '도보', '기차', '비행기', '렌트카'],
  budget: ['50만원 이하', '50만원-100만원', '100만원-200만원', '200만원-300만원', '300만원 이상'],
  tempo: ['여유', '조금 여유', '적당히', '조금 바쁨', '바쁨'],
};
const keyFor = (userId, tripId) => `travel-maker.trip-conditions.v1.${userId}.${tripId}`;
function serverBudget(amount) {
  if (typeof amount !== 'number' || !Number.isFinite(amount)) return null;
  const index = [500000, 1000000, 2000000, 3000000].findIndex(limit => amount <= limit);
  return choices.budget[index < 0 ? 4 : index];
}
export function readTripConditions(storage, userId, trip) {
  const defaults = { companion: trip.members?.length === 1 ? '혼자' : '친구', transport: '대중교통', budget: '50만원-100만원', tempo: '적당히' };
  let saved;
  try { saved = JSON.parse(storage.getItem(keyFor(userId, trip.trip_id))); } catch { /* Preserve a damaged source; use safe defaults for display. */ }
  const restored = { ...defaults };
  for (const [key, values] of Object.entries(choices)) if (values.includes(saved?.[key])) restored[key] = saved[key];
  restored.budget = serverBudget(trip.budget) ?? restored.budget;
  return restored;
}
export function saveTripConditions(storage, userId, tripId, conditions) {
  if (!userId || !tripId || Object.entries(choices).some(([key, values]) => !values.includes(conditions[key]))) throw new Error('여행 조건을 다시 확인해 주세요.');
  storage.setItem(keyFor(userId, tripId), JSON.stringify(conditions));
}
