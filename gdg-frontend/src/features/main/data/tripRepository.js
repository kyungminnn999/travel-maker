export function createTripRepository(
  storage,
  key = "travel-maker.main.demo.v1",
) {
  return {
    key,
    load() {
      try {
        const raw = storage.getItem(key);
        if (!raw) return { snapshot: null, error: null };
        const parsed = JSON.parse(raw);
        if (
          parsed.schemaVersion !== 1 ||
          !Array.isArray(parsed.trips) ||
          !parsed.profile ||
          typeof parsed.profile !== "object" ||
          Array.isArray(parsed.profile) ||
          parsed.trips.some(
            (trip) =>
              !trip.id ||
              !Array.isArray(trip.participants) ||
              trip.participants.some((person) => !person?.id) ||
              !Array.isArray(trip.days) ||
              trip.days.some(
                (day) =>
                  !day?.id ||
                  !Array.isArray(day.activities) ||
                  day.activities.some(
                    (activity) =>
                      !activity?.id || !Array.isArray(activity.participantIds),
                  ),
              ),
          )
        )
          throw new Error("invalid");
        return { snapshot: parsed, error: null };
      } catch {
        return {
          snapshot: null,
          error:
            "저장된 여행을 읽지 못했어요. 기존 기록을 유지한 채 새 화면을 표시합니다.",
        };
      }
    },
    save(snapshot) {
      try {
        storage.setItem(key, JSON.stringify(snapshot));
      } catch {
        throw new Error(
          "기기에 저장하지 못했어요. 저장 공간과 브라우저 설정을 확인해 주세요.",
        );
      }
    },
    clear() {
      storage.removeItem(key);
    },
    recover(snapshot) {
      this.save(snapshot);
    },
  };
}
