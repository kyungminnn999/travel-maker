import { EmptyState, Icon, Photo, TypeFilters } from "./ui.jsx";
import {
  filterActivities,
  formatDateRange,
  getVisitProgress,
} from "./model/trip.js";
import { TripHeading } from "./HomePage.jsx";

export default function SchedulePage({
  trip,
  day,
  now,
  tripControls,
  type,
  onTypeChange,
  onOpenDay,
  onCreateTrip,
}) {
  if (!trip)
    return (
      <div className="tm-scroll">
        <EmptyState
          title="아직 여행 일정이 없어요"
          action={onCreateTrip}
          label="여행 만들기"
        />
      </div>
    );
  const days = trip.days
    .map((day) => ({ ...day, visible: filterActivities(day.activities, type) }))
    .filter((day) => !type || day.visible.length);
  return (
    <div className="tm-scroll tm-schedule">
      <TripHeading trip={trip} day={day} now={now} actions={tripControls} />
      <div className="tm-summary">
        <div>
          <small>여행지역</small>
          <strong>{trip.destination}</strong>
        </div>
        <div>
          <small>동행 인원</small>
          <strong>총 {trip.participants.length}명</strong>
        </div>
        <div>
          <small>여행일정</small>
          <strong>{formatDateRange(trip.startDate, trip.endDate)}</strong>
        </div>
      </div>
      <TypeFilters value={type} onChange={onTypeChange} />
      <div className="tm-day-list">
        {days.length ? (
          days.map((day) => {
            const progress = getVisitProgress(day, trip.userId);
            return (
              <button
                className="tm-day-card"
                type="button"
                key={day.id}
                onClick={() => onOpenDay(day.id)}
              >
                <span className="tm-day-card-heading">
                  <b>DAY {day.dayNumber}</b>
                  <strong>{day.title}</strong>
                </span>
                <span className="tm-day-card-photos">
                  {day.visible.slice(0, 3).map((activity) => (
                    <Photo src={activity.image} key={activity.id} />
                  ))}
                  {!day.visible.length && (
                    <span className="tm-day-no-events">
                      일정을 추가해 보세요
                    </span>
                  )}
                  <Icon name="chevron" size={24} />
                </span>
                <span className="tm-day-card-meta">
                  {day.visible.length}개의 일정
                  {progress.visited > 0 &&
                    " · 방문 " + progress.visited + "/" + progress.total}
                </span>
              </button>
            );
          })
        ) : (
          <EmptyState title="해당 유형의 일정이 없어요">
            다른 유형을 선택하거나 선택한 필터를 한 번 더 눌러 전체 일정을
            확인해 보세요.
          </EmptyState>
        )}
      </div>
    </div>
  );
}
