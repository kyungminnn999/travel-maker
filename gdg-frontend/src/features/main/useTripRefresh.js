import { useCallback, useEffect, useRef, useState } from "react";

export default function useTripRefresh({ source, tripId, userId, repository, dispatch, reloadLocal, onError }) {
  const sequence = useRef(0), pending = useRef(false);
  const [refreshing, setRefreshing] = useState(false), [updatedByTrip, setUpdatedByTrip] = useState({});
  const invalidate = useCallback(() => {
    sequence.current++;
    pending.current = false;
  }, []);
  const cancel = useCallback(() => {
    invalidate();
    setRefreshing(false);
  }, [invalidate]);
  const refresh = useCallback(async (target = {}) => {
    if (pending.current) return false;
    const targetId = target.tripId ?? tripId;
    if (!targetId) return false;
    const ticket = ++sequence.current;
    pending.current = true;
    setRefreshing(true);
    try {
      if (source === "remote") {
        const fresh = await repository.load(targetId, { id: userId }, undefined, { activeOnly: true });
        if (ticket !== sequence.current) return false;
        dispatch({ type: "trip/replace", trip: fresh }, { allowVolatile: true });
      } else reloadLocal();
      if (ticket !== sequence.current) return false;
      setUpdatedByTrip((previous) => ({ ...previous, [targetId]: new Date().toISOString() }));
      onError("");
      return true;
    } catch (problem) {
      if (ticket === sequence.current) onError("일정을 새로 불러오지 못했어요. " + (problem.message || "다시 시도해 주세요."));
      return false;
    } finally {
      if (ticket === sequence.current) { pending.current = false; setRefreshing(false); }
    }
  }, [source, tripId, userId, repository, dispatch, reloadLocal, onError]);
  useEffect(() => {
    let active = true;
    queueMicrotask(() => { if (active && source === "remote" && tripId) void refresh(); });
    return () => { active = false; invalidate(); };
  }, [source, tripId, refresh, invalidate]);
  return { refresh, cancel, refreshing, lastUpdated: updatedByTrip[tripId] ?? null };
}
