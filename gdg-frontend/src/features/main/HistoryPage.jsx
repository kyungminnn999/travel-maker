import { EmptyState, Icon, PageHeader } from "./ui.jsx";
import { formatDateRange } from "./model/trip.js";

export default function HistoryPage({
  trips,
  onOpenTrip,
  onBack,
  loading,
  error,
}) {
  return (
    <>
      <PageHeader title="지난 여행" onBack={onBack} />
      <div className="tm-scroll tm-history">
        <p className="tm-muted">함께 만든 여행길을 다시 꺼내 보세요.</p>
        {loading && <p role="status">여행 기록을 불러오고 있어요…</p>}
        {error && (
          <p className="tm-form-error" role="alert">
            {error}
          </p>
        )}
        {!trips.length && !loading ? (
          <EmptyState title="아직 지난 여행이 없어요">
            여행을 마치면 함께한 일정이 이곳에 남아요.
          </EmptyState>
        ) : (
          trips.map((trip) => (
            <button
              className="tm-history-trip"
              type="button"
              key={trip.id ?? trip.trip_id}
              onClick={() => onOpenTrip(trip)}
              disabled={loading}
            >
              <span className="tm-history-icon">
                <Icon name="calendar" size={28} />
              </span>
              <span>
                <strong>
                  {trip.title || (trip.destination ?? trip.city) + " 여행"}
                </strong>
                <small>
                  {formatDateRange(
                    trip.startDate ?? trip.start_date,
                    trip.endDate ?? trip.end_date,
                  )}
                </small>
              </span>
              <Icon name="chevron" size={20} />
            </button>
          ))
        )}
      </div>
    </>
  );
}
