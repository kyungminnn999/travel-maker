import { useEffect, useMemo, useRef, useState } from "react";
import "./TripHome.css";

const demoSchedule = [
  { time: "10:00", title: "우에노 공원" },
  { time: "12:00", title: "아메요코에서 점심" },
  { time: "16:00", title: "오카치마치 쇼핑" },
];
const labels = ["이전 일정", "현재 일정", "다음 일정"];
const demoCompanions = ["나", "동행인1", "동행인2", "동행인3"];

const MODE_LABELS = [
  { id: "common", label: "공통 일정" },
  { id: "separate", label: "분리 일정" },
  { id: "alternate", label: "번갈아 일정" },
];

function TripMap({ mapData, destination = "도쿄" }) {
  const [zoom, setZoom] = useState(1);
  const [expanded, setExpanded] = useState(false);
  const hasRealMap = Boolean(mapData?.markers?.length);

  return (
    <div className={`trip-map${expanded ? " trip-map-expanded" : ""}`}>
      {hasRealMap ? (
        <svg
          className="trip-map-art"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          role="img"
          aria-label={`${destination} 오늘의 이동 경로 지도`}
        >
          <g style={{ transform: `scale(${zoom})`, transformOrigin: "center" }}>
            <rect width="100" height="100" fill="#ecefe7" />
            <g fill="#d7ead3">
              <rect x="4" y="8" width="22" height="16" rx="3" />
              <rect x="70" y="10" width="22" height="18" rx="3" />
              <rect x="68" y="68" width="24" height="18" rx="3" />
            </g>
            <g stroke="#ffffff" strokeWidth="1.6" fill="none" opacity="0.9">
              <path d="M0 18 L100 16 M0 44 L100 46 M0 74 L100 72 M22 0 L18 100 M55 0 L52 100 M82 0 L84 100" />
            </g>
            {mapData.routes.map((route) => (
              <polyline
                key={route.id}
                points={route.points}
                fill="none"
                stroke="#8e4cd7"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={route.type === "dashed" ? "2.5 2.5" : undefined}
              />
            ))}
            {mapData.markers.map((marker, index) => (
              <g key={marker.id ?? index}>
                <circle
                  cx={marker.x}
                  cy={marker.y}
                  r={index === 0 ? 3.5 : 4.2}
                  fill={index === 0 ? "#918d9b" : "#8e4cd7"}
                  stroke="#ffffff"
                  strokeWidth="1.2"
                />
                <text
                  x={marker.x}
                  y={marker.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="#ffffff"
                  fontSize="3.6"
                  fontWeight="700"
                >
                  {index + 1}
                </text>
                <text
                  x={marker.x}
                  y={Math.max(7, marker.y - 6)}
                  textAnchor="middle"
                  fill="#302539"
                  fontSize="3.6"
                  fontWeight="600"
                >
                  {marker.label}
                </text>
              </g>
            ))}
          </g>
        </svg>
      ) : (
        <svg
          className="trip-map-art"
          viewBox="0 0 329 239"
          role="img"
          aria-label={`${destination} 여행 경로`}
        >
          <g style={{ transform: `scale(${zoom})`, transformOrigin: "center" }}>
            <path fill="#cadfca" d="M12 39Q37 27 65 38L111 42l11 37-18 31-64 14Q11 129 10 103Z" />
            <path fill="none" stroke="#bedae5" strokeWidth="24" d="M231-8Q215 37 253 77T301 150Q312 199 337 250" />
            <g fill="none" stroke="white">
              <path strokeWidth="7" d="M-15 16L78-4M33 4l139 237M-8 102L344 5M-8 194L344 100M-8 237L349 146M110 249l237-62" />
              <path strokeWidth="4" d="M-9 60L212-1M-4 146L337 61M-8 179l36 66M-4 25l70 215M84-4l139 244M136-4l140 247M186-4l146 248M241-4l97 165M292-4l46 76" />
            </g>
            <path d="m53 86 28 40 54-15 24 35 64-17 33 56" fill="none" stroke="white" strokeWidth="8" strokeLinejoin="round" />
            <path d="m53 86 28 40 54-15 24 35 28-3" fill="none" stroke="#8e4cd7" strokeWidth="4" strokeLinejoin="round" />
            <path d="m187 143 36-14 33 56" fill="none" stroke="#8e4cd7" strokeWidth="4" strokeDasharray="4 5" />
            <rect x="105" y="93" width="123" height="28" rx="14" fill="#302539" />
            <text x="166.5" y="107" fill="white" opacity=".9" fontSize="12" fontWeight="700" dominantBaseline="central" textAnchor="middle">
              {destination} 경로
            </text>
          </g>
        </svg>
      )}
      <span className="trip-map-label">오늘의 경로</span>
      <div className="trip-map-tools">
        <button type="button" aria-label="지도 확대" onClick={() => setZoom(Math.min(zoom + 0.25, 2))}><MapIcon type="plus" /></button>
        <button type="button" aria-label="지도 축소" onClick={() => setZoom(Math.max(zoom - 0.25, 1))}><MapIcon type="minus" /></button>
        <button type="button" aria-label={expanded ? "지도 닫기" : "지도 크게 보기"} aria-expanded={expanded} onClick={() => setExpanded(!expanded)}><MapIcon type={expanded ? "close" : "expand"} /></button>
      </div>
    </div>
  );
}

function MapIcon({ type }) {
  const paths = {
    plus: "M12 3v18M3 12h18",
    minus: "M3 12h18",
    expand: "M14 5v5h5m-5 0 7-7M10 19v-5H5m5 0-7 7",
    close: "m5 5 14 14M19 5 5 19",
  };
  return <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[type]} /></svg>;
}

function TripTabIcon({ tab }) {
  return (
    <svg viewBox="0 0 40 40" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
      {tab === "home" && <path d="M7 16a4 4 0 0 1 1.4-3L17.5 5a4 4 0 0 1 5 0l9.1 8a4 4 0 0 1 1.4 3v15a4 4 0 0 1-4 4H11a4 4 0 0 1-4-4Zm9 19V23h8v12" />}
      {tab === "schedule" && <><rect x="3.5" y="8" width="33" height="28" rx="1" strokeWidth="1.4" /><path d="M11 2v10M29 2v10" strokeWidth="1.4" /><path fill="currentColor" stroke="none" d="M4 8h32v7H4zm7 11h7v4h-7zm11 0h7v4h-7zM11 27h7v4h-7zm11 0h7v4h-7z" /></>}
      {tab === "profile" && <><circle cx="20" cy="20" r="17" /><circle cx="20" cy="16" r="6" /><path fill="currentColor" stroke="none" d="M9 33a11 11 0 0 1 22 0 17 17 0 0 1-22 0" /></>}
    </svg>
  );
}

const demoDays = [1, 2, 3].map((id) => ({
  id,
  title: "프로그램명",
  schedule: id === 1 ? demoSchedule : [],
}));

const TODAY_MIDNIGHT = new Date();
TODAY_MIDNIGHT.setHours(0, 0, 0, 0);

function TripChevron({ back = false }) {
  return <svg viewBox="0 0 12 26" width="12" height="26" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d={back ? "m8 7-5 6 5 6" : "m2 1 8 12-8 12"} /></svg>;
}

function PhotoSheet({ onClose, onFile, onReset }) {
  const dialog = useRef(null);
  const fileInput = useRef(null);
  useEffect(() => {
    const sheet = dialog.current;
    sheet.showModal();
    return () => sheet.close();
  }, []);

  return (
    <dialog ref={dialog} className="trip-photo-sheet" onCancel={(event) => { event.preventDefault(); onClose(); }} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }} aria-labelledby="trip-photo-title">
      <div className="trip-photo-sheet-content">
        <div className="trip-sheet-handle" aria-hidden="true" />
        <h2 id="trip-photo-title">프로필 사진 수정</h2>
        <input ref={fileInput} type="file" accept="image/*" hidden onChange={(event) => {
          const file = event.target.files?.[0];
          if (file?.type.startsWith("image/")) onFile(file);
        }} />
        <button type="button" onClick={() => fileInput.current.click()}>앨범에서 사진 선택 <TripChevron /></button>
        <button type="button" onClick={onReset}>기본 이미지로 변경 <TripChevron /></button>
        <button type="button" onClick={onClose}>취소 <TripChevron /></button>
      </div>
    </dialog>
  );
}

function formatDateRangeLabel(startStr, endStr) {
  if (!startStr || !endStr) return "";
  const [sy, sm, sd] = String(startStr).split("-");
  const [, em, ed] = String(endStr).split("-");
  if (!sy || !sm || !sd || !em || !ed) return `${startStr} - ${endStr}`;
  return `${sy}.${sm}.${sd} – ${em}.${ed}`;
}

function TripProfile({
  photo,
  name,
  preferenceTitle,
  preferenceTags,
  companions,
  activeTripTitle,
  dates,
  dayNumber,
  activeTrips,
  currentTripId,
  pendingInvitationsCount,
  onPhoto,
  onHome,
  onSelectTrip,
  onCreateNewTrip,
  onOpenInvitations,
  onHistory,
  onLogout,
  onRetake,
  onInvite,
}) {
  const displayTags = preferenceTags?.length > 0 ? preferenceTags.slice(0, 5) : ["로컬 맛집", "골목 산책", "여유로운 일정"];
  const otherTrips = (activeTrips ?? []).filter((trip) => trip.trip_id !== currentTripId);

  return (
    <section className="trip-profile">
      <h1>마이페이지</h1>
      <div className="trip-profile-identity">
        <button className="trip-avatar" type="button" onClick={onPhoto} aria-label="프로필 사진 수정">
          {photo && <img src={photo} alt="" />}
          <span aria-hidden="true"><svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="m3 10 7-7 3 3-7 7H3z" /></svg></span>
        </button>
        <div><p><strong>{name}</strong> 님 반가워요!</p><small>나의 여행 프로필</small></div>
        <button className="trip-logout" type="button" onClick={onLogout}>로그아웃</button>
      </div>

      {pendingInvitationsCount > 0 && onOpenInvitations && (
        <button className="trip-invite-banner" type="button" onClick={onOpenInvitations}>
          <span>새 여행 초대가 {pendingInvitationsCount}건 있어요</span>
          <TripChevron />
        </button>
      )}

      <div className="trip-preferences">
        <div>
          <strong>{preferenceTitle || "나의 취향 여행자"}</strong>
          <button type="button" onClick={onRetake}>다시 검사하기 <TripChevron /></button>
        </div>
        <ul>{displayTags.map((tag) => <li key={tag}>{tag}</li>)}</ul>
      </div>

      <div className="trip-profile-section">
        <div className="trip-section-heading">
          <h2>함께하는 동반자</h2>
          <button className="trip-add-companion" type="button" onClick={onInvite}>동반자 추가 ＋</button>
        </div>
        <ul className="trip-profile-companions">
          {companions.length > 0 ? companions.map((person, index) => (
            <li key={person.id ?? index}>
              {person.avatar ? (
                <img className="trip-companion-avatar" src={person.avatar} alt="" />
              ) : (
                <TripTabIcon tab="profile" />
              )}
              <div>
                <strong>{person.name}</strong>
                {person.interests && <small>{person.interests}</small>}
              </div>
            </li>
          )) : (
            <li><TripTabIcon tab="profile" /><div><strong>혼자 떠나는 여행</strong><small>동반자를 초대할 수 있어요</small></div></li>
          )}
        </ul>
      </div>

      <div className="trip-profile-section">
        <div className="trip-section-heading">
          <h2>진행 중인 여행</h2>
          {onCreateNewTrip && (
            <button className="trip-add-companion" type="button" onClick={onCreateNewTrip}>새 여행 ＋</button>
          )}
        </div>
        <button className="trip-active-travel" type="button" onClick={onHome}>
          <strong>{activeTripTitle}</strong>
          <span>{dates}</span>
          <small>동행인 {Math.max(1, companions.length + 1)}명과 함께　│　여행 {dayNumber}일차</small>
          <TripChevron />
        </button>
        {otherTrips.map((item) => (
          <button
            className="trip-active-travel trip-secondary-travel"
            type="button"
            key={item.trip_id}
            onClick={() => onSelectTrip?.(item.trip_id)}
          >
            <strong>{item.title}</strong>
            <span>{formatDateRangeLabel(item.start_date, item.end_date)}</span>
            <small>{item.destination} · {item.member_count}명</small>
            <TripChevron />
          </button>
        ))}
      </div>

      <button className="trip-history-link" type="button" onClick={onHistory}>
        <strong>지난 여행</strong><span>함께 다녀온 여행과 일정을 다시 확인해요.</span><TripChevron />
      </button>
    </section>
  );
}

function TripSubpage({ page, pastTrips, selectedPastTrip, selectedPastItinerary, pastLoading, onBack, onPastSchedule }) {
  const title = page === "history" ? "지난 여행" : (selectedPastTrip?.title ?? "지난 일정");

  return (
    <section className="trip-subpage">
      <header><button type="button" onClick={onBack} aria-label="뒤로 가기"><TripChevron back /></button><h1>{title}</h1></header>
      {page === "history" && (
        <>
          <p>함께 다녀온 여행을 다시 만나보세요.</p>
          {pastTrips.length === 0 ? (
            <p className="trip-past-empty">완료되거나 지난 여행이 아직 없습니다.</p>
          ) : (
            <div className="trip-past-list">
              {pastTrips.map((trip) => (
                <article className="trip-past-card" key={trip.trip_id}>
                  <div><h2>{trip.title}</h2><span>여행 완료</span></div>
                  <p>{formatDateRangeLabel(trip.start_date, trip.end_date)}</p>
                  <p>{trip.destination} · 동행인 {trip.member_count}명과 함께</p>
                  <button type="button" onClick={() => onPastSchedule(trip)}>지난 일정 확인 <TripChevron /></button>
                </article>
              ))}
            </div>
          )}
        </>
      )}
      {page === "pastSchedule" && (
        <div className="trip-past-detail">
          <p>{formatDateRangeLabel(selectedPastTrip?.start_date, selectedPastTrip?.end_date)}</p>
          {pastLoading && <p>저장된 일정을 불러오는 중...</p>}
          {!pastLoading && (!selectedPastItinerary || selectedPastItinerary.days?.length === 0) && (
            <p>저장된 세부 일정이 없습니다.</p>
          )}
          {!pastLoading && selectedPastItinerary?.days?.map((day, dayIdx) => (
            <article className="trip-past-day" key={day.id ?? dayIdx}>
              <h3>DAY {dayIdx + 1} · {day.title}</h3>
              <ul>
                {(day.schedule ?? []).map((item, idx) => (
                  <li key={item.id ?? idx}>
                    <time>{item.time}</time>
                    <strong>{item.title}</strong>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function TripScheduleList({ destination = "일본", days, date, endDate, count, onOpenDay }) {
  const [filter, setFilter] = useState(null);
  const formatDay = (day) => `${day.getMonth() + 1}.${day.getDate()}`;
  const dates = date && endDate ? `${date.getFullYear()}.${formatDay(date)}-${formatDay(endDate)}` : "2026.11.3-11.5";

  const filteredEntries = useMemo(() => {
    const mapped = days.map((day, originalIndex) => ({ day, originalIndex }));
    if (!filter) return mapped;
    return mapped.filter(({ day }) =>
      (day.schedule ?? []).some((item) => (item.type ?? "common") === filter),
    );
  }, [days, filter]);

  return (
    <section className="trip-plan" aria-label="여행 일정">
      <dl className="trip-plan-summary">
        <div><dt>여행지역</dt><dd>{destination}</dd></div>
        <div><dt>동행 인원</dt><dd>총 {count}명</dd></div>
        <div><dt>여행일정</dt><dd>{dates}</dd></div>
      </dl>
      <div className="trip-plan-filters" role="group" aria-label="일정 유형">
        {MODE_LABELS.map((item) => (
          <button
            type="button"
            key={item.id}
            aria-pressed={filter === item.id}
            onClick={() => setFilter(filter === item.id ? null : item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <ul className="trip-plan-days">
        {filteredEntries.map(({ day, originalIndex }) => (
          <li key={day.id ?? originalIndex}>
            <button type="button" aria-label={`Day ${originalIndex + 1} 일정 상세 보기`} onClick={() => onOpenDay(originalIndex)}>
              <strong><span>DAY {originalIndex + 1}</span>{day.title ?? "프로그램명"}</strong>
              <span className="trip-plan-images" aria-hidden="true">
                {[0, 1, 2].map((slot) => <span key={slot}>{day.images?.[slot] && <img src={day.images[slot]} alt="" />}</span>)}
              </span>
              <TripChevron />
            </button>
          </li>
        ))}
        {filteredEntries.length === 0 && (
          <li className="trip-plan-empty">선택한 유형에 해당하는 일정이 없습니다.</li>
        )}
      </ul>
    </section>
  );
}

export default function TripHome({
  trip = null,
  trips = [],
  days = demoDays,
  scheduleDays = days,
  date,
  endDate,
  companions,
  profileName = "여행자",
  profilePhoto,
  preferenceTitle,
  preferenceTags,
  pendingInvitationsCount = 0,
  onUpdateProfilePhoto,
  onSelectTrip,
  onLoadPastTripItinerary,
  onCreateNewTrip,
  onOpenInvitations,
  onLogout,
  onRetake,
  onInvite,
  renderSchedule,
}) {
  const [tab, setTab] = useState("home");
  const [page, setPage] = useState(null);
  const [dayIndex, setDayIndex] = useState(null);
  const [showPhotoSheet, setShowPhotoSheet] = useState(false);
  const [localPhoto, setLocalPhoto] = useState(undefined);
  const [selectedPastTrip, setSelectedPastTrip] = useState(null);
  const [selectedPastItinerary, setSelectedPastItinerary] = useState(null);
  const [pastLoading, setPastLoading] = useState(false);
  const content = useRef(null);

  const photo = localPhoto !== undefined ? localPhoto : profilePhoto;

  useEffect(() => {
    content.current?.scrollTo(0, 0);
  }, [tab, page, dayIndex]);

  useEffect(() => () => {
    if (localPhoto?.startsWith("blob:")) URL.revokeObjectURL(localPhoto);
  }, [localPhoto]);

  const currentDayNumber = useMemo(() => {
    if (!date) return 1;
    const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const diffDays = Math.floor((TODAY_MIDNIGHT - start) / 86_400_000) + 1;
    return Math.min(Math.max(1, diffDays), Math.max(1, days.length));
  }, [date, days.length]);

  const todayDay = days[currentDayNumber - 1] ?? days[0];
  const schedule = todayDay?.schedule ?? demoSchedule;
  const names = companions?.map((person) => person.name) ?? demoCompanions;
  const profileCompanions = companions?.filter((person, index) => person.id !== "me" && (person.name !== "나" || index !== 0)) ?? [];

  const { activeTrips, pastTrips } = useMemo(() => {
    const active = [];
    const past = [];
    for (const item of trips) {
      const endParts = item.end_date ? String(item.end_date).split("-").map(Number) : null;
      const itemEnd = endParts?.length === 3 ? new Date(endParts[0], endParts[1] - 1, endParts[2]) : null;
      if (item.status === "COMPLETED" || (itemEnd && itemEnd < TODAY_MIDNIGHT)) {
        past.push(item);
      } else {
        active.push(item);
      }
    }
    return { activeTrips: active, pastTrips: past };
  }, [trips]);

  const displayDate = useMemo(() => {
    if (!date) return null;
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + currentDayNumber - 1);
  }, [date, currentDayNumber]);

  const dayLabel = displayDate ? `${displayDate.getMonth() + 1}월 ${displayDate.getDate()}일` : "11월 3일";
  const monthDay = (value) => `${String(value.getMonth() + 1).padStart(2, "0")}.${String(value.getDate()).padStart(2, "0")}`;
  const startLabel = date ? `${date.getFullYear()}.${monthDay(date)}` : "2026.11.03";
  const endLabel = endDate ? monthDay(endDate) : "11.05";
  const nights = Math.max(0, days.length - 1);
  const tabs = [["home", "홈"], ["schedule", "일정"], ["profile", "마이페이지"]];

  const destination = trip?.destination ?? "도쿄";
  const tripTitle = trip?.title ?? `${destination} 여행`;

  const handleOpenPastSchedule = async (pastTrip) => {
    setSelectedPastTrip(pastTrip);
    setSelectedPastItinerary(null);
    setPage("pastSchedule");
    if (!onLoadPastTripItinerary) return;
    setPastLoading(true);
    try {
      const result = await onLoadPastTripItinerary(pastTrip);
      setSelectedPastItinerary(result);
    } finally {
      setPastLoading(false);
    }
  };

  if (dayIndex !== null) {
    return renderSchedule({ dayIndex, onBack: () => setDayIndex(null) });
  }

  return (
    <div className={`trip-home trip-tab-${tab}`}>
      <main className="trip-content" ref={content}>
        {page ? (
          <TripSubpage
            page={page}
            pastTrips={pastTrips}
            selectedPastTrip={selectedPastTrip}
            selectedPastItinerary={selectedPastItinerary}
            pastLoading={pastLoading}
            onBack={() => setPage(page === "pastSchedule" ? "history" : null)}
            onPastSchedule={handleOpenPastSchedule}
          />
        ) : (
          <>
            {tab !== "profile" && (
              <header className="trip-header">
                <p>{dayLabel} · 여행 {currentDayNumber}일차</p>
                <h1>{tripTitle}</h1>
              </header>
            )}
            {tab === "schedule" && (
              <TripScheduleList
                destination={destination}
                days={scheduleDays}
                date={date}
                endDate={endDate}
                count={companions?.length ?? 1}
                onOpenDay={setDayIndex}
              />
            )}
            {tab === "profile" && (
              <TripProfile
                photo={photo}
                name={profileName}
                preferenceTitle={preferenceTitle}
                preferenceTags={preferenceTags}
                companions={profileCompanions}
                activeTripTitle={tripTitle}
                dates={`${startLabel} – ${endLabel} · ${nights}박 ${days.length}일`}
                dayNumber={currentDayNumber}
                activeTrips={activeTrips}
                currentTripId={trip?.trip_id}
                pendingInvitationsCount={pendingInvitationsCount}
                onPhoto={() => setShowPhotoSheet(true)}
                onHome={() => setTab("home")}
                onSelectTrip={(tripId) => {
                  onSelectTrip?.(tripId);
                  setTab("home");
                }}
                onCreateNewTrip={onCreateNewTrip}
                onOpenInvitations={onOpenInvitations}
                onHistory={() => setPage("history")}
                onLogout={onLogout}
                onRetake={onRetake}
                onInvite={onInvite}
              />
            )}
            {tab === "home" && <TripMap mapData={todayDay?.map} destination={destination} />}
            {tab === "home" && (
              <section className="trip-schedule" aria-labelledby="trip-schedule-title">
                <div className="trip-section-heading">
                  <h2 id="trip-schedule-title">오늘 일정</h2>
                  <button type="button" onClick={() => setTab("schedule")}>전체 보기 ›</button>
                </div>
                <ul>
                  {schedule.slice(0, 3).map((event, index) => (
                    <li className={index === 1 ? "trip-current-event" : undefined} key={event.id ?? index}>
                      <strong className="trip-event-time">{event.time}</strong>
                      <div>{labels[index] && <small>{labels[index]}</small>}<strong>{event.title}</strong></div>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {tab === "home" && (
              <section className="trip-companions" aria-labelledby="trip-companions-title">
                <div className="trip-section-heading">
                  <h2 id="trip-companions-title">함께하는 동행</h2>
                  <span>총 {names.length}명 참여</span>
                </div>
                <ul>{names.map((name, index) => <li key={index}><span aria-hidden="true" />{name}</li>)}</ul>
              </section>
            )}
          </>
        )}
      </main>
      {!page && (
        <nav className="trip-tabs" aria-label="여행 메뉴">
          {tabs.map(([id, label]) => (
            <button type="button" key={id} aria-label={label} aria-current={tab === id ? "page" : undefined} onClick={() => setTab(id)}>
              <TripTabIcon tab={id} />
            </button>
          ))}
        </nav>
      )}
      {showPhotoSheet && (
        <PhotoSheet
          onClose={() => setShowPhotoSheet(false)}
          onFile={async (file) => {
            setShowPhotoSheet(false);
            if (onUpdateProfilePhoto) {
              await onUpdateProfilePhoto(file);
            } else {
              setLocalPhoto(URL.createObjectURL(file));
            }
          }}
          onReset={async () => {
            setShowPhotoSheet(false);
            if (onUpdateProfilePhoto) {
              await onUpdateProfilePhoto(null);
            } else {
              setLocalPhoto(null);
            }
          }}
        />
      )}
    </div>
  );
}
