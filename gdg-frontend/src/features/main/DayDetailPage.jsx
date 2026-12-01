import { useEffect, useRef } from "react";
import { Icon, PageHeader, Photo, EmptyState } from "./ui.jsx";
import {
  formatDate,
  getVisitProgress,
  TYPES,
  filterActivities,
} from "./model/trip.js";
import TripMap, { MapLegend } from "./TripMap.jsx";
import { getSplitBlock } from "./model/splitBlock.js";
import { isReferencePhoto } from "../../data/travelPhotos.js";

export default function DayDetailPage({
  trip,
  day,
  onBack,
  onEdit,
  onOpenActivity,
  onOpenMap,
  onEditBlock,
  readOnly = false,
  filter = null,
}) {
  const visible = filterActivities(day.activities, filter);
  const blocks = [];
  for (const event of visible) {
    const existing =
      event.parallelBlockId &&
      blocks.find((x) => x.id === event.parallelBlockId);
    if (existing) existing.activities.push(event);
    else
      blocks.push({
        id: event.parallelBlockId || event.id,
        time: event.startTime,
        activities: [event],
      });
  }
  const progress = getVisitProgress(
    { ...day, activities: visible },
    trip.userId,
  );
  return (
    <>
      <PageHeader
        title={"Day " + day.dayNumber}
        onBack={onBack}
        action={
          !readOnly && (
            <button
              className="tm-icon-button"
              type="button"
              aria-label="일정 편집"
              onClick={onEdit}
            >
              <img
                src="/assets/day-detail-edit.png"
                width="28"
                height="28"
                alt=""
              />
            </button>
          )
        }
      />
      <div className="tm-scroll tm-day-detail">
        <p className="tm-day-subtitle">
          {formatDate(day.date)} · {trip.city}
        </p>
        <div className="tm-progress">
          <span>나의 방문 기록</span>
          <strong>
            {progress.visited} / {progress.total}
          </strong>
          <progress
            value={progress.visited}
            max={progress.total || 1}
            aria-label="방문 완료율"
          />
        </div>
        {blocks.length ? (
          <div className="tm-timeline">
            {blocks.map((block) => (
              <div
                className={
                  "tm-timeline-block" +
                  (block.activities.some((x) => x.type === "separate")
                    ? " split"
                    : "")
                }
                key={block.id}
              >
                <time>{block.time || "미정"}</time>
                <span className="tm-timeline-node" />
                <div className="tm-timeline-content">
                  {block.activities.some((a) => a.parallelBlockId) && (
                    <div className="tm-split-heading">
                      <h2>{getSplitBlock(day, block.id)?.title || "각자의 취향을 즐기는 시간"}</h2>
                      <small>전체 예상 비용 {getSplitBlock(day, block.id)?.estimatedCost.toLocaleString()} {trip.currency || "KRW"}</small>
                      {!readOnly && onEditBlock && <button type="button" className="tm-text-button" onClick={() => onEditBlock(block.id)}>묶음 수정</button>}
                    </div>
                  )}
                  {block.activities.map((activity) => (
                    <button
                      type="button"
                      className="tm-timeline-activity"
                      key={activity.id}
                      onClick={() => onOpenActivity(activity.id)}
                    >
                      <span>
                        {activity.type === "separate" && (
                          <small>{activity.participantLabel}</small>
                        )}
                        <strong>{activity.title}</strong>
                        <span className="tm-timeline-type">
                          {TYPES.find((x) => x.id === activity.type)?.label}
                          {activity.visitedAtByParticipant?.[trip.userId] &&
                            " · 방문 완료"}
                        </span>
                      </span>
                      <Icon name="chevron" size={20} />
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title="오늘의 첫 일정을 추가해 보세요"
            action={!readOnly ? onEdit : null}
            label="일정 추가"
          />
        )}
      </div>
      <div className="tm-footer-action">
        <button
          className="tm-primary"
          type="button"
          aria-label="지도에서 보기"
          onClick={onOpenMap}
        >
          지도에서 보기
        </button>
      </div>
    </>
  );
}
export function PlaceDetailPage({
  trip,
  day,
  activity,
  onBack,
  onMap,
  onVisit,
  readOnly = false,
}) {
  const next = day.activities.find(
    (x) =>
      x.startTime >= activity.endTime &&
      x.id !== activity.id &&
      x.participantIds.some((id) => activity.participantIds.includes(id)),
  );
  const visited = activity.visitedAtByParticipant?.[trip.userId];
  const mine = activity.participantIds.includes(trip.userId);
  return (
    <>
      <PageHeader title="일정 상세" onBack={onBack} />
      <div className="tm-scroll tm-place-detail">
        <p className="tm-place-date">
          <b>Day {day.dayNumber}</b>
          <span>
            {formatDate(day.date)} · {trip.city}
          </span>
        </p>
        <div className="tm-place-title">
          <h1>{activity.title}</h1>
          <span className="tm-type-badge">
            {TYPES.find((x) => x.id === activity.type)?.label}
          </span>
        </div>
        <Photo
          src={activity.image}
          alt={activity.title + (isReferencePhoto(activity.image) ? " 참고 사진" : "")}
          className="tm-place-photo"
          showReference={isReferencePhoto(activity.image)}
        />
        <dl className="tm-place-facts">
          <div>
            <dt>
              <Icon name="clock" />
              <span>방문시간</span>
            </dt>
            <dd>
              {activity.startTime || "미정"}
              {activity.endTime && " – " + activity.endTime}
            </dd>
          </div>
          <div>
            <dt>
              <Icon name="people" />
              <span>함께하는 사람</span>
            </dt>
            <dd>{activity.participantLabel}</dd>
          </div>
          {activity.address && (
            <div>
              <dt>
                <Icon name="pin" />
                <span>위치</span>
              </dt>
              <dd>{activity.address}</dd>
            </div>
          )}
        </dl>
        {activity.description && (
          <p className="tm-place-description">{activity.description}</p>
        )}
        {activity.recommendationReason && (
          <div className="tm-reason">
            <strong>우리를 위한 추천 이유</strong>
            <p>{activity.recommendationReason}</p>
            {activity.type === "alternate" && activity.pickedBy.length > 0 && (
              <small>
                {activity.pickedBy
                  .map(
                    (id) =>
                      trip.participants.find((p) => p.id === id)?.name ??
                      "동행자",
                  )
                  .join(" · ")}
                님의 취향을 함께 즐겨요.
              </small>
            )}
          </div>
        )}
        {next && (
          <div className="tm-next-stop">
            <b>다음 일정</b>
            <time>{next.startTime}</time>
            <strong>{next.title}</strong>
          </div>
        )}
        {!readOnly && mine && (
          <button
            type="button"
            className={"tm-visit-button" + (visited ? " visited" : "")}
            onClick={onVisit}
          >
            <Icon name="check" size={20} />
            {visited ? "방문 완료 · 기록 보기" : "이 장소 방문 기록하기"}
          </button>
        )}
        {!readOnly && mine && (
          <p className="tm-local-note">방문 기록은 이 기기에 저장돼요.</p>
        )}
      </div>
      <div className="tm-footer-action">
        <button
          className="tm-primary"
          type="button"
          aria-label="장소 지도에서 보기"
          onClick={onMap}
        >
          {activity.location ? "지도에서 보기" : "이날의 지도 보기"}
        </button>
      </div>
    </>
  );
}
export function MapPage({
  trip,
  day,
  selectedId,
  onSelect,
  onBack,
  onOpenActivity,
  onDayChange,
  filter = null,
}) {
  const backRef = useRef(onBack);
  useEffect(() => {
    backRef.current = onBack;
  }, [onBack]);
  useEffect(() => {
    document
      .querySelector('.tm-page-header button[aria-label="뒤로 가기"]')
      ?.focus();
    const handler = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        backRef.current();
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);
  const visible = filterActivities(day.activities, filter);
  const selected = day.activities.find((x) => x.id === selectedId);
  return (
    <>
      <PageHeader title="우리의 여행길" onBack={onBack} />
      <div className="tm-scroll tm-map-page">
        <div className="tm-day-tabs">
          {trip.days.map((d) => (
            <button
              key={d.id}
              type="button"
              className={d.id === day.id ? "active" : ""}
              onClick={() => onDayChange(d.id)}
            >
              Day {d.dayNumber}
            </button>
          ))}
        </div>
        <p className="tm-day-subtitle">
          {formatDate(day.date)} · {trip.city}
        </p>
        <TripMap
          activities={day.activities}
          participants={trip.participants}
          participantId={trip.userId}
          type={filter}
          selectedActivityId={selectedId}
          onSelectActivity={onSelect}
          expanded
        />
        <MapLegend
          activities={day.activities}
          participants={trip.participants}
          participantId={trip.userId}
          type={filter}
        />
        {selected && (
          <button
            className="tm-map-place-card"
            type="button"
            onClick={() => onOpenActivity(selected.id)}
          >
            <span>
              <small>
                {selected.startTime} · {selected.participantLabel}
              </small>
              <strong>{selected.title}</strong>
            </span>
            <Icon name="chevron" size={20} />
          </button>
        )}
        <div className="tm-map-stop-list" aria-label="지도에 표시한 일정">
          {visible.map((activity) => (
            <button
              type="button"
              aria-pressed={activity.id === selectedId}
              onClick={() => onSelect(activity.id)}
              key={activity.id}
            >
              <span>
                {day.activities.findIndex((item) => item.id === activity.id) +
                  1}
              </span>
              <strong>
                {activity.title}
                {activity.visitedAtByParticipant?.[trip.userId] && (
                  <span className="tm-map-visited-label"> · 방문 완료</span>
                )}
              </strong>
              <small>
                {activity.location
                  ? activity.participantLabel
                  : "위치 정보 없음"}
              </small>
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
