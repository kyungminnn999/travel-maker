import { validateActivity, timeMinutes } from "./trip.js";

export function getSplitBlock(day, blockId) {
  const activities = (day?.activities ?? []).filter((activity) => activity.parallelBlockId === blockId);
  if (!activities.length) return null;
  const metadata = (Array.isArray(day.splitBlocks) ? day.splitBlocks : []).find((block) => block && typeof block === "object" && block.id === blockId);
  const hasMetadata = Boolean(metadata && typeof metadata.title === "string" && Number.isFinite(timeMinutes(metadata.startTime)) && Number.isFinite(timeMinutes(metadata.endTime)) && Number.isSafeInteger(metadata.estimatedCost) && metadata.estimatedCost >= 0);
  return {
    id: blockId,
    serverItemId: activities[0].serverItemId,
    title: "각자의 취향을 즐기는 시간",
    startTime: activities.map((a) => a.startTime).sort()[0],
    endTime: activities.map((a) => a.endTime).sort().at(-1),
    estimatedCost: 0,
    ...(hasMetadata ? metadata : {}),
    hasMetadata,
    activities,
    participantIds: [...new Set(activities.flatMap((a) => a.participantIds))],
  };
}
export function splitBlockChanges(draft, original, current) {
  const fields = { title: "묶음 이름", startTime: "시작 시간", endTime: "종료 시간", estimatedCost: "예상 비용" };
  const apiKeys = { title: "title", startTime: "start_time", endTime: "end_time", estimatedCost: "estimated_cost" };
  const normalize = (key, value) => key === "estimatedCost" ? Number(value) : String(value ?? "").trim();
  const merged = {}, payload = {};
  for (const key of Object.keys(fields)) {
    const before = normalize(key, original[key]), proposed = normalize(key, draft[key]), latest = normalize(key, current[key]);
    const changed = proposed !== before;
    if (changed && latest !== before && latest !== proposed)
      throw new Error(`동행자가 ${fields[key]}을 변경했어요. 새로고침한 뒤 다시 편집해 주세요.`);
    merged[key] = changed ? proposed : latest;
    if (changed && proposed !== latest) payload[apiKeys[key]] = proposed;
  }
  return { draft: merged, payload };
}
export function validateSplitBlock(draft, day, blockId) {
  const block = getSplitBlock(day, blockId);
  if (!block) return { valid: false, errors: { block: "분리 일정을 다시 불러와 주세요." } };
  const result = validateActivity({ ...draft, participantIds: block.participantIds }, {
    ...day, activities: day.activities.filter((a) => a.parallelBlockId !== blockId),
  });
  if (draft.title?.trim().length > 255) result.errors.title = "묶음 이름은 255자 이하로 입력해 주세요.";
  if (!Number.isSafeInteger(Number(draft.estimatedCost)) || Number(draft.estimatedCost) < 0)
    result.errors.cost = "전체 예상 비용은 0 이상의 정수로 입력해 주세요.";
  return { valid: Object.keys(result.errors).length === 0, errors: result.errors };
}
