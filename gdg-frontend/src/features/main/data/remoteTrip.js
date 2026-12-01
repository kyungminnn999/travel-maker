import { normalizeTrip, mergeLocalVisits } from "../model/trip.js";
import { getSplitBlock, validateSplitBlock, splitBlockChanges } from "../model/splitBlock.js";

export function toItemPayload(draft, { creating = false } = {}) {
  const payload = {
    title: draft.title.trim(),
    start_time: draft.startTime,
    end_time: draft.endTime,
    estimated_cost: Number(draft.estimatedCost ?? 0),
  };
  if (creating) {
    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        draft.placeId ?? "",
      )
    )
      throw new Error("검색 결과에 등록된 장소를 선택해 주세요.");
    if (draft.type === "separate")
      throw new Error("분리 그룹 추가는 현재 지원되지 않아요.");
    Object.assign(payload, {
      place_id: draft.placeId,
      description: draft.description || "",
      mode: draft.type || "common",
      display_order: draft.displayOrder ?? 1,
    });
  }
  return payload;
}
export function createRemoteTripRepository(api) {
  return {
    async loadHistory(target, user, cachedTrips = []) {
      if (target.source === "demo") return target;
      const fresh = await this.load(target.trip_id ?? target.id, user);
      return mergeLocalVisits(
        fresh,
        cachedTrips.find((trip) => trip.id === fresh.id),
      );
    },
    async load(tripId, user, itineraryId, { activeOnly = false } = {}) {
      const [trip, itineraries] = await Promise.all([
        api.getTripDetail(tripId),
        itineraryId ? Promise.resolve([]) : api.getItineraries(tripId),
      ]);
      const selectedId =
        itineraryId ??
        itineraries.find((x) => x.status === "ACTIVE")?.itinerary_id ??
        (!activeOnly ? itineraries[0]?.itinerary_id : null);
      if (!selectedId) throw new Error("확정된 여행 일정이 없어요.");
      const itinerary = await api.getItineraryDetail(tripId, selectedId);
      return normalizeTrip({
        itinerary,
        trip,
        participants: trip.members,
        user,
        source: "remote",
      });
    },
    async saveBlock(trip, day, draft, blockId, original = getSplitBlock(day, blockId)) {
      if (!original?.hasMetadata) throw new Error("분리 묶음의 원본 정보가 없어요. 새로고침한 뒤 편집해 주세요.");
      const current = await this.load(trip.id, { id: trip.userId }, undefined, { activeOnly: true });
      if (current.itineraryId !== trip.itineraryId)
        throw new Error("동행자가 새로운 일정을 확정했어요. 새로고침한 뒤 다시 편집해 주세요.");
      const currentDay = current.days.find((d) => d.id === day.id);
      const block = getSplitBlock(currentDay, blockId);
      if (!block?.serverItemId) throw new Error("분리 일정의 원본을 다시 불러와 주세요.");
      const changes = splitBlockChanges(draft, original, block);
      const validation = validateSplitBlock(changes.draft, currentDay, blockId);
      if (!validation.valid) throw new Error(Object.values(validation.errors).join(" "));
      if (!Object.keys(changes.payload).length) return current;
      await api.updateItineraryItem(trip.id, block.serverItemId, changes.payload);
      try { return await this.load(trip.id, { id: trip.userId }, undefined, { activeOnly: true }); }
      catch (cause) {
        throw Object.assign(new Error("분리 일정은 저장됐지만 최신 내용을 불러오지 못했어요. 다시 불러와 주세요.", { cause }), { committed: true });
      }
    },
    async save(trip, day, draft, editing, { expectedItemId } = {}) {
      if (expectedItemId && editing?.id !== expectedItemId) throw new Error("수정하던 일정이 변경됐어요. 새로고침한 뒤 다시 열어 주세요.");
      const active = (await api.getItineraries(trip.id)).find((item) => item.status === "ACTIVE");
      if (active?.itinerary_id !== trip.itineraryId) throw new Error("동행자가 새로운 일정을 확정했어요. 새로고침한 뒤 다시 편집해 주세요.");
      if (editing) {
        if (editing.parallelBlockId)
          throw new Error("분리 일정의 개별 그룹 수정은 현재 지원되지 않아요.");
        if (!editing.serverItemId)
          throw new Error(
            "원본 일정 ID를 확인할 수 없어요. 다시 불러와 주세요.",
          );
        await api.updateItineraryItem(
          trip.id,
          editing.serverItemId,
          toItemPayload(draft),
        );
      } else {
        if (!day.serverDayId || !trip.itineraryId)
          throw new Error(
            "원본 날짜 정보를 확인할 수 없어요. 다시 불러와 주세요.",
          );
        await api.addItineraryItem(
          trip.id,
          trip.itineraryId,
          day.serverDayId,
          toItemPayload(
            { ...draft, displayOrder: day.activities.length + 1 },
            { creating: true },
          ),
        );
      }
      try {
        return await this.load(trip.id, { id: trip.userId }, undefined, { activeOnly: true });
      } catch (cause) {
        throw Object.assign(
          new Error(
            "일정은 저장됐지만 최신 내용을 불러오지 못했어요. 다시 불러와 주세요.",
            { cause },
          ),
          { committed: true },
        );
      }
    },
    async remove(trip, activity) {
      if (!activity.serverItemId)
        throw new Error("원본 일정 ID를 확인할 수 없어요.");
      await api.deleteItineraryItem(trip.id, activity.serverItemId);
      try {
        return await this.load(trip.id, { id: trip.userId }, undefined, { activeOnly: true });
      } catch (cause) {
        throw Object.assign(
          new Error(
            "일정은 삭제됐지만 최신 내용을 불러오지 못했어요. 다시 불러와 주세요.",
            { cause },
          ),
          { committed: true },
        );
      }
    },
  };
}
