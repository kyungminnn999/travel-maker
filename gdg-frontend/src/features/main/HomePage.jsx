import TripMap from "./TripMap.jsx";
import { Avatar, EmptyState, Icon } from "./ui.jsx";
import {
  dateKey,
  formatDate,
  selectDay,
  selectCurrentEvents,
  getTripDayNumber,
} from "./model/trip.js";

export function TripHeading({ trip, day, now, actions }) {
  const today = dateKey(now, trip.timeZone);
  const displayDate =
    day?.date ||
    (today < trip.startDate
      ? trip.startDate
      : today > trip.endDate
        ? trip.endDate
        : today);
  const number = getTripDayNumber(trip, displayDate);
  const suffix =
    today < trip.startDate
      ? "여행 예정"
      : today > trip.endDate
        ? "여행의 기록"
        : number
          ? "여행 " + number + "일차"
          : "일정 준비 중";
  return (
    <header className="tm-trip-heading">
      <div className="tm-heading-copy">
      <p>
        {formatDate(displayDate)} · {suffix}
      </p>
      <h1>{trip.title}</h1>
      </div>
      {actions}
    </header>
  );
}
export default function HomePage({
  trip,
  profile,
  tripControls,
  now,
  onOpenDay,
  onOpenActivity,
  onOpenMap,
  onCreateTrip,
  onReload,
}) {
  if (!trip)
    return (
      <div className="tm-scroll">
        <EmptyState
          title="다음 여행을 준비해 볼까요?"
          action={onCreateTrip}
          label="새 여행 만들기"
        >
          함께할 사람과 새로운 여행길을 만들어 보세요.
        </EmptyState>
      </div>
    );
  const day = selectDay(trip, now);
  if (!day)
    return (
      <div className="tm-scroll tm-home">
        <TripHeading trip={trip} day={null} now={now} actions={tripControls} />
        <EmptyState
          title="이날의 일정 정보가 없어요"
          action={onReload}
          label="다시 불러오기"
        >
          일정 탭에서 다른 날짜를 확인하거나 여행 일정을 다시 불러와 주세요.
        </EmptyState>
      </div>
    );
  const events = selectCurrentEvents(day, now, trip.timeZone, trip.userId);
  const current = events.current[0],
    next = events.next[0];
  const rows = [
    { label: "이전 일정", event: events.previous[0] },
    { label: "현재 일정", event: current, active: true },
    { label: "다음 일정", event: next },
  ].filter((row) => row.event);
  return (
    <div className="tm-scroll tm-home">
      <TripHeading trip={trip} day={day} now={now} actions={tripControls} />
      <TripMap
        activities={day?.activities}
        participants={trip.participants}
        participantId={trip.userId}
        selectedActivityId={current?.id}
        onSelectActivity={(id) => onOpenActivity(day.id, id)}
        onExpandedChange={() => onOpenMap(day.id)}
      />
      <section className="tm-section">
        <div className="tm-section-heading">
          <h2>
            {dateKey(now, trip.timeZone) === day?.date
              ? "오늘 일정"
              : formatDate(day?.date) + " 일정"}
          </h2>
          <button type="button" onClick={() => onOpenDay(day?.id)}>
            전체 보기 <span aria-hidden="true">›</span>
          </button>
        </div>
        {rows.length ? (
          <div className="tm-current-list">
            {rows.map(({ label, event, active }) => (
              <button
                type="button"
                className={"tm-current-card" + (active ? " active" : "")}
                onClick={() => onOpenActivity(day.id, event.id)}
                key={label}
              >
                <time>{event.startTime || "미정"}</time>
                <span>
                  <small>{label}</small>
                  <strong>{event.title}</strong>
                </span>
                {event.visitedAtByParticipant?.[trip.userId] && (
                  <Icon name="check" size={18} />
                )}
              </button>
            ))}
          </div>
        ) : (
          <EmptyState title="이날의 일정이 없어요">
            일정 탭에서 새로운 장소를 추가해 보세요.
          </EmptyState>
        )}
      </section>
      <section className="tm-section tm-companions">
        <div className="tm-section-heading">
          <h2>함께하는 동행</h2>
          <small>
            {current
              ? "현재 일정에 " + current.participantIds.length + "명 참여"
              : "총 " + trip.participants.length + "명"}
          </small>
        </div>
        <div className="tm-companion-scroll">
          {trip.participants.map((person) => (
            <span
              className={
                "tm-companion-pill" +
                (current?.participantIds.includes(person.id)
                  ? " participating"
                  : "")
              }
              key={person.id}
            >
              <Avatar
                person={person.id === trip.userId && profile
                  ? { ...person, photo: profile.photo, avatar: profile.photo }
                  : person}
              />
              <strong>{person.id === trip.userId ? "나" : person.name}</strong>
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}
