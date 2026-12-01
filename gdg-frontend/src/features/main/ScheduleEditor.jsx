import { useState } from "react";
import { Icon, PageHeader, EmptyState, Photo } from "./ui.jsx";
import {
  makeId,
  timeMinutes,
  TYPES,
  validateActivity,
  layoutActivities,
} from "./model/trip.js";
import { searchLocalPlaces } from "./data/localPlaces.js";
import TripMap from "./TripMap.jsx";

export function ScheduleBoard({
  trip,
  day,
  onBack,
  onDayChange,
  onAdd,
  onSelect,
}) {
  const placements = layoutActivities(day.activities);
  const startHour = Math.min(
    10,
    ...day.activities
      .map((x) => Math.floor(timeMinutes(x.startTime) / 60))
      .filter(Number.isFinite),
  );
  const endHour = Math.max(
    22,
    ...day.activities
      .map((x) => Math.ceil(timeMinutes(x.endTime) / 60))
      .filter(Number.isFinite),
  );
  const hours = Array.from(
    { length: endHour - startHour + 1 },
    (_, i) => startHour + i,
  );
  return (
    <>
      <PageHeader
        title="일정 편집"
        onBack={onBack}
        action={
          <button
            type="button"
            className="tm-icon-button tm-purple"
            aria-label="일정 추가"
            onClick={onAdd}
          >
            <Icon name="plus" size={28} />
          </button>
        }
      />
      <div className="tm-day-tabs">
        {trip.days.map((d) => (
          <button
            className={day.id === d.id ? "active" : ""}
            key={d.id}
            type="button"
            onClick={() => onDayChange(d.id)}
          >
            Day {d.dayNumber}
          </button>
        ))}
      </div>
      <div className="tm-scroll tm-board-scroll">
        <div className="tm-time-grid" style={{ height: hours.length * 76 }}>
          {hours.map((hour, index) => (
            <div className="tm-hour-row" style={{ top: index * 76 }} key={hour}>
              <time>
                <small>{hour < 12 ? "오전" : hour === 12 ? "" : "오후"}</small>
                {hour === 12 ? "정오" : (hour % 12 || 12) + "시"}
              </time>
              <i />
            </div>
          ))}
          {day.activities.map((activity) => {
            const placement = placements.find(
              (item) => item.id === activity.id,
            ) ?? { lane: 0, laneCount: 1 };
            const peers = { length: placement.laneCount },
              index = placement.lane;
            const start = timeMinutes(activity.startTime),
              end = timeMinutes(activity.endTime);
            if (!Number.isFinite(start)) return null;
            return (
              <button
                type="button"
                className="tm-grid-event"
                key={activity.id}
                style={{
                  top: ((start - startHour * 60) / 60) * 76,
                  height: Math.max(
                    35,
                    (((end || start + 30) - start) / 60) * 76,
                  ),
                  left:
                    "calc(64px + (100% - 74px) * " +
                    index +
                    "/" +
                    peers.length +
                    ")",
                  width: "calc((100% - 74px) / " + peers.length + " - 3px)",
                }}
                onClick={() => onSelect(activity)}
              >
                <strong>{activity.title}</strong>
                <small>
                  {activity.startTime} – {activity.endTime}
                </small>
                {activity.type === "separate" && (
                  <small>{activity.participantLabel}</small>
                )}
              </button>
            );
          })}
          {!day.activities.length && (
            <EmptyState
              title="아직 일정이 없어요"
              action={onAdd}
              label="첫 일정 추가"
            />
          )}
        </div>
      </div>
      <div className="tm-footer-action">
        <button className="tm-primary" type="button" onClick={onBack}>
          편집 완료
        </button>
      </div>
    </>
  );
}

export default function ScheduleEditor({
  trip,
  day,
  activity,
  onSave,
  onBack,
  onSearchPlaces,
}) {
  const remote = trip.source === "remote";
  const [draft, setDraft] = useState(() =>
    activity
      ? { ...activity }
      : {
          id: makeId(),
          title: "",
          startTime: "10:00",
          endTime: "11:00",
          type: "common",
          participantIds: trip.participants.map((p) => p.id),
          placeId: null,
          location: null,
          description: "",
          image: "",
          estimatedCost: 0,
          displayOrder: day.activities.length + 1,
          visitedAtByParticipant: {},
          pickedBy: [],
          parallelBlockId: null,
        },
  );
  const [query, setQuery] = useState(""),
    [results, setResults] = useState(remote ? [] : searchLocalPlaces("")),
    [searched, setSearched] = useState(!remote),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [picking, setPicking] = useState(false);
  const set = (key, value) =>
    setDraft((current) => ({ ...current, [key]: value }));
  const search = async () => {
    if (!query.trim() && remote) return;
    setBusy(true);
    setError("");
    setSearched(true);
    try {
      const found = remote
        ? await onSearchPlaces(query.trim())
        : searchLocalPlaces(query);
      setResults(
        (Array.isArray(found)
          ? found
          : (found?.places ?? found?.content ?? [])
        ).map((p) => ({
          id: p.id ?? p.place_id,
          title: p.title ?? p.name,
          description: p.description ?? p.address ?? "",
          image: p.image ?? p.image_url ?? "",
          location:
            p.location ??
            (typeof p.latitude === "number" && typeof p.longitude === "number"
              ? { lat: p.latitude, lng: p.longitude }
              : null),
        })),
      );
    } catch (problem) {
      setError(problem.message || "장소를 검색하지 못했어요.");
    } finally {
      setBusy(false);
    }
  };
  const choose = (place) => {
    setDraft((current) => ({
      ...current,
      placeId: place.id,
      title: place.title,
      description: place.description,
      image: place.image,
      location: place.location,
    }));
  };
  const changeType = (type) => {
    setDraft((current) => ({
      ...current,
      type,
      participantIds:
        type === "separate"
          ? [trip.userId]
          : trip.participants.map((p) => p.id),
    }));
  };
  const save = async (event) => {
    event.preventDefault();
    setError("");
    const validation = validateActivity(draft, day, activity?.id);
    if (!validation.valid) {
      setError(Object.values(validation.errors).join(" "));
      return;
    }
    if (remote && !activity && !draft.placeId) {
      setError("검색 결과에서 장소를 선택해 주세요.");
      return;
    }
    setBusy(true);
    try {
      const ids =
        draft.type === "separate"
          ? draft.participantIds
          : trip.participants.map((p) => p.id);
      await onSave({
        ...draft,
        title: draft.title.trim(),
        participantIds: ids,
        participantLabel: ids
          .map((id) =>
            id === trip.userId
              ? "나"
              : (trip.participants.find((p) => p.id === id)?.name ?? "동행자"),
          )
          .join(" · "),
        groupId: draft.type === "separate" ? [...ids].sort().join("|") : "all",
        estimatedCost: Number(draft.estimatedCost || 0),
      });
    } catch (problem) {
      setError(problem.message || "저장하지 못했어요.");
    } finally {
      setBusy(false);
    }
  };
  if (picking)
    return (
      <>
        <PageHeader title="장소 위치 선택" onBack={() => setPicking(false)} />
        <div className="tm-scroll tm-location-picker">
          <p>지도를 눌러 장소의 위치를 지정해 주세요.</p>
          <TripMap
            activities={draft.location ? [draft] : []}
            participants={trip.participants}
            onPickLocation={(location) => set("location", location)}
            expanded
          />
          <p>
            {draft.location
              ? draft.location.lat.toFixed(5) +
                ", " +
                draft.location.lng.toFixed(5)
              : "위치가 선택되지 않았어요."}
          </p>
        </div>
        <div className="tm-footer-action">
          <button
            type="button"
            className="tm-primary"
            onClick={() => setPicking(false)}
          >
            이 위치로 선택
          </button>
        </div>
      </>
    );
  return (
    <>
      <PageHeader
        title={activity ? "일정 수정" : "일정 추가"}
        onBack={onBack}
      />
      <form className="tm-editor-form" onSubmit={save}>
        <div className="tm-scroll tm-form-body">
          <p className="tm-editor-date">
            Day {day.dayNumber} · {day.date}
          </p>
          {!activity && (
            <section className="tm-field">
              <label htmlFor="tm-place-search">어디로 떠나볼까요?</label>
              <div className="tm-search-row">
                <input
                  id="tm-place-search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="장소 이름 검색"
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      void search();
                    }
                  }}
                />
                <button
                  type="button"
                  aria-label="장소 검색"
                  disabled={busy}
                  onClick={search}
                >
                  <Icon name="search" size={21} />
                </button>
              </div>
              <div className="tm-search-results">
                {results.slice(0, 6).map((place) => (
                  <button
                    type="button"
                    className={draft.placeId === place.id ? "selected" : ""}
                    onClick={() => choose(place)}
                    key={place.id}
                  >
                    <Photo src={place.image} />
                    <span>
                      <strong>{place.title}</strong>
                      <small>{place.description}</small>
                    </span>
                    {draft.placeId === place.id && (
                      <Icon name="check" size={18} />
                    )}
                  </button>
                ))}
              </div>
              {searched && !busy && !results.length && (
                <p className="tm-field-note">
                  {remote
                    ? "등록된 장소가 없어요. 다른 이름으로 검색해 주세요."
                    : "검색 결과가 없어요. 아래에 장소 이름을 직접 입력할 수 있어요."}
                </p>
              )}
            </section>
          )}
          <div className="tm-field">
            <label htmlFor="tm-event-title">일정명</label>
            <input
              id="tm-event-title"
              value={draft.title}
              maxLength={100}
              onChange={(event) => set("title", event.target.value)}
              placeholder="일정 이름을 입력해 주세요"
              required
            />
          </div>
          <div className="tm-time-fields">
            <div className="tm-field">
              <label htmlFor="tm-start">시작 시간</label>
              <input
                id="tm-start"
                type="time"
                value={draft.startTime}
                onInput={(event) => set("startTime", event.target.value)}
                onChange={(event) => set("startTime", event.target.value)}
                required
              />
            </div>
            <div className="tm-field">
              <label htmlFor="tm-end">종료 시간</label>
              <input
                id="tm-end"
                type="time"
                value={draft.endTime}
                onInput={(event) => set("endTime", event.target.value)}
                onChange={(event) => set("endTime", event.target.value)}
                required
              />
            </div>
          </div>
          <fieldset className="tm-field">
            <legend>일정 유형</legend>
            <div className="tm-editor-types">
              {TYPES.map((type) => (
                <button
                  type="button"
                  aria-pressed={draft.type === type.id}
                  className={draft.type === type.id ? "active" : ""}
                  disabled={
                    remote && (Boolean(activity) || type.id === "separate")
                  }
                  onClick={() => changeType(type.id)}
                  key={type.id}
                >
                  {type.label}
                </button>
              ))}
            </div>
            {remote && activity && (
              <p className="tm-field-note">
                현재 일정은 이름·시간·예산을 수정할 수 있어요.
              </p>
            )}
          </fieldset>
          {!remote && draft.type === "separate" && (
            <fieldset className="tm-field">
              <legend>함께 이동할 사람</legend>
              <div className="tm-participant-options">
                {trip.participants.map((person) => (
                  <label key={person.id}>
                    <input
                      type="checkbox"
                      checked={draft.participantIds.includes(person.id)}
                      onChange={() =>
                        set(
                          "participantIds",
                          draft.participantIds.includes(person.id)
                            ? draft.participantIds.filter(
                                (id) => id !== person.id,
                              )
                            : [...draft.participantIds, person.id],
                        )
                      }
                    />
                    {person.id === trip.userId ? "나" : person.name}
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          <div className="tm-field">
            <label htmlFor="tm-cost">
              예상 비용 ({trip.currency || "KRW"})
            </label>
            <input
              id="tm-cost"
              type="number"
              min="0"
              value={draft.estimatedCost}
              onChange={(event) => set("estimatedCost", event.target.value)}
            />
          </div>
          {!remote && (
            <div className="tm-field">
              <label>장소 위치</label>
              <button
                type="button"
                className="tm-outline"
                onClick={() => setPicking(true)}
              >
                <Icon name="pin" size={19} />
                {draft.location
                  ? "지도에서 위치 변경"
                  : "지도에서 직접 위치 선택"}
              </button>
              {draft.location && (
                <small>
                  {draft.location.lat.toFixed(5)},{" "}
                  {draft.location.lng.toFixed(5)}
                </small>
              )}
              <p className="tm-field-note">
                위치를 지정하면 지도에서도 일정을 볼 수 있어요.
              </p>
            </div>
          )}
          {error && (
            <p className="tm-form-error" role="alert">
              {error}
            </p>
          )}
        </div>
        <div className="tm-footer-action">
          <button className="tm-primary" type="submit" disabled={busy}>
            {busy ? "저장 중…" : activity ? "변경 내용 저장" : "일정 추가"}
          </button>
        </div>
      </form>
    </>
  );
}
