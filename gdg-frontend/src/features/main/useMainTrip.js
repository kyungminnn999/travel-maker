import { useCallback, useRef, useState } from "react";
import { restoreMainState, tripReducer } from "./model/tripReducer.js";
import { createTripRepository } from "./data/tripRepository.js";
import { withTripTimeZone } from "./model/timeZone.js";
import { withTripVisits } from "./model/trip.js";

export default function useMainTrip(
  initialTrip,
  initialProfile,
  { remote = false } = {},
) {
  const [repository] = useState(() =>
    createTripRepository(
      window.localStorage,
      remote
        ? "travel-maker.main.user." + initialProfile.id + ".v1"
        : "travel-maker.main.demo.v1",
    ),
  );
  const [loaded] = useState(() => repository.load());
  const [storageError, setStorageError] = useState(loaded.error);
  const corrupted = useRef(Boolean(loaded.error));
  const [state, setState] = useState(() => {
    return restoreMainState(loaded.snapshot, initialTrip, initialProfile, {
      remote,
    });
  });
  const ref = useRef(state);
  const dispatch = useCallback(
    (action, { allowVolatile = false } = {}) => {
      const next = tripReducer(ref.current, action);
      try {
        if (corrupted.current)
          throw new Error(
            "저장된 기록을 복구하거나 초기화한 뒤 다시 시도해 주세요.",
          );
        repository.save(next);
        setStorageError(null);
      } catch (error) {
        setStorageError(error.message);
        if (!allowVolatile) throw error;
      }
      ref.current = next;
      setState(next);
      return next;
    },
    [repository],
  );
  const resetStorage = () => {
    try {
      repository.recover(ref.current);
      corrupted.current = false;
      setStorageError(null);
    } catch (error) {
      setStorageError(error.message);
    }
  };
  const reloadFromStorage = useCallback(() => {
    const latest = repository.load();
    if (latest.error) {
      corrupted.current = true;
      const message = latest.error;
      setStorageError(message);
      throw new Error(message);
    }
    if (!latest.snapshot) {
      if (corrupted.current) throw new Error("손상된 기록을 복구한 뒤 다시 시도해 주세요.");
      try { repository.save(ref.current); setStorageError(null); }
      catch (problem) { setStorageError(problem.message); throw problem; }
      return;
    }
    corrupted.current = false;
    ref.current = latest.snapshot;
    setState(latest.snapshot);
    setStorageError(null);
  }, [repository]);
  return {
    ...state,
    trips: state.trips.map((trip) => withTripTimeZone(withTripVisits(trip, state.visitRecords?.[trip.id]), state.tripTimeZones)),
    trip: withTripTimeZone(withTripVisits(state.trips.find((x) => x.id === state.activeTripId), state.visitRecords?.[state.activeTripId]), state.tripTimeZones),
    dispatch,
    storageError,
    resetStorage,
    reloadFromStorage,
  };
}
