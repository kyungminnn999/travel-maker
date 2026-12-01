import { useState, useEffect } from "react";
import HomePage from "./HomePage.jsx";
import SchedulePage from "./SchedulePage.jsx";
import DayDetailPage, { PlaceDetailPage, MapPage } from "./DayDetailPage.jsx";
import ScheduleEditor, { ScheduleBoard } from "./ScheduleEditor.jsx";
import SplitBlockEditor from "./SplitBlockEditor.jsx";
import ProfilePage from "./ProfilePage.jsx";
import HistoryPage from "./HistoryPage.jsx";
import useMainTrip from "./useMainTrip.js";
import useTripRefresh from "./useTripRefresh.js";
import { createDemoTrip, demoProfile } from "./data/demoTrip.js";
import {
  normalizeTrip,
  selectDay,
  dateKey,
  makeId,
  addDays,
  withTripVisits,
} from "./model/trip.js";
import { createRemoteTripRepository } from "./data/remoteTrip.js";
import { logoutWithLocalState } from "./data/sessionActions.js";
import * as api from "../../services/travelApi.js";
import { Icon, Sheet, EmptyState, PageHeader } from "./ui.jsx";
import TripControls from "./TripControls.jsx";
import { withTripTimeZone } from "./model/timeZone.js";
import "./main.css";

const remoteRepository = createRemoteTripRepository(api);
export default function MainApp({
  source = "demo",
  itinerary,
  serverTrip,
  participants,
  user,
  dates,
  travelDetails,
  profileName,
  profilePhoto,
  onUpdateProfilePhoto,
  preferenceTitle,
  preferenceTags,
  serverTrips = [],
  onLogout,
  onRetake,
  onInvite,
  onCreateTrip,
  onSelectTrip,
  onOpenInvitations,
  pendingInvitationsCount = 0,
  renderRetake,
}) {
  const [initialTrip] = useState(() =>
    source === "remote"
      ? serverTrip
        ? normalizeTrip({
            itinerary,
            trip: serverTrip,
            participants,
            user,
            dates,
            travelDetails,
            source: "remote",
          })
        : null
      : createDemoTrip(),
  );
  const initialProfile =
    source === "remote"
      ? {
          id: user?.id,
          name: profileName || user?.nickname || "여행자",
          photo: profilePhoto || "",
          defaultPhoto: "",
          preferenceTitle,
          tags: preferenceTags ?? [],
        }
      : demoProfile;
  const store = useMainTrip(initialTrip, initialProfile, {
    remote: source === "remote",
  });
  const {
    trip, profile: savedProfile, trips, dispatch, storageError, resetStorage,
  } = store;
  const profile = source === "remote"
    ? { ...savedProfile, photo: profilePhoto || "", defaultPhoto: "", localPhoto: false }
    : savedProfile;
  const initialTripId = initialTrip?.id;
  const [route, setRoute] = useState(() => ({
    name: ["home", "schedule", "profile"].includes(store.lastScreen)
      ? store.lastScreen
      : "home",
  }));
  const [stack, setStack] = useState([]);
  const [refreshPending, setRefreshPending] = useState(false);
  const [type, setType] = useState(null),
    [now, setNow] = useState(() => new Date()),
    [sheet, setSheet] = useState(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [historyTrip, setHistoryTrip] = useState(null),
    [retaking, setRetaking] = useState(false);
  const [inviteEmail, setInviteEmail] = useState(""),
    [newCity, setNewCity] = useState(""),
    [newStart, setNewStart] = useState(() => dateKey(new Date())),
    [newEnd, setNewEnd] = useState(() => addDays(dateKey(new Date()), 2));
  const tripRefresh = useTripRefresh({ source, tripId: source === "remote" ? initialTripId : trip?.id,
    userId: initialProfile.id, repository: remoteRepository, dispatch, reloadLocal: store.reloadFromStorage, onError: setError });
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);
  const push = (next) => {
    tripRefresh.cancel();
    setStack((current) => [...current, route]);
    setRoute({
      ...next,
      returnFocus: document.activeElement?.getAttribute("aria-label"),
    });
    setError("");
  };
  const back = () => {
    const focusLabel = route.name === "map" ? route.returnFocus : null;
    if (focusLabel)
      requestAnimationFrame(() =>
        [...document.querySelectorAll("button[aria-label]")]
          .find((button) => button.getAttribute("aria-label") === focusLabel)
          ?.focus(),
      );
    setRoute(stack.at(-1) || { name: "home" });
    setStack((current) => current.slice(0, -1));
    setError("");
  };
  const tab = (name) => {
    setStack([]);
    setHistoryTrip(null);
    setRoute({ name });
    setError("");
    try {
      dispatch({ type: "screen/set", screen: name });
    } catch (problem) {
      setError(problem.message);
    }
  };
  const viewTrip = withTripTimeZone(withTripVisits(historyTrip || trip, store.visitRecords?.[(historyTrip || trip)?.id]), store.tripTimeZones);
  const day =
    viewTrip?.days.find((x) => x.id === route.dayId) ??
    selectDay(viewTrip, now);
  const activity = day?.activities.find((x) => x.id === route.activityId);
  const remote = source === "remote";
  const run = async (work) => {
    setBusy(true);
    setError("");
    try {
      await work();
      return true;
    } catch (problem) {
      setError(problem.message || "요청을 처리하지 못했어요.");
      return false;
    } finally {
      setBusy(false);
    }
  };
  const reload = async () => {
    if (await tripRefresh.refresh({ tripId: refreshPending?.tripId ?? trip?.id })) setRefreshPending(false);
  };
  const save = async (draft) => {
    if (refreshPending) throw new Error("최신 일정을 먼저 다시 불러와 주세요.");
    if (!day || day.id !== route.dayId || (route.activityId && !activity)) throw new Error("수정하던 일정이 변경됐어요. 새로고침한 뒤 다시 열어 주세요.");
    tripRefresh.cancel();
    if (viewTrip.source === "remote") {
      try {
        dispatch(
          {
            type: "trip/replace",
            trip: await remoteRepository.save(viewTrip, day, draft, activity, { expectedItemId: route.activityId }),
          },
          { allowVolatile: true },
        );
      } catch (problem) {
        if (!problem.committed) throw problem;
        back();
        setRefreshPending({
          tripId: viewTrip.id,
          itineraryId: viewTrip.itineraryId,
        });
        setError(problem.message);
        return;
      }
    } else
      dispatch({
        type: activity ? "activity/update" : "activity/add",
        tripId: viewTrip.id,
        dayId: day.id,
        activity: draft,
      });
    back();
  };
  const remove = async (target) => {
    if (refreshPending) {
      setError("최신 일정을 먼저 다시 불러와 주세요.");
      return;
    }
    tripRefresh.cancel();
    const done = await run(async () => {
      if (viewTrip.source === "remote") {
        try {
          dispatch(
            {
              type: "trip/replace",
              trip: await remoteRepository.remove(viewTrip, target),
            },
            { allowVolatile: true },
          );
        } catch (problem) {
          if (problem.committed) {
            setRefreshPending({
              tripId: viewTrip.id,
              itineraryId: viewTrip.itineraryId,
            });
            setSheet(null);
          }
          throw problem;
        }
      } else
        dispatch({
          type: "activity/delete",
          tripId: viewTrip.id,
          dayId: day.id,
          activityId: target.id,
        });
    });
    if (done) setSheet(null);
  };
  const saveSplitBlock = async (draft, original) => {
    if (refreshPending) throw new Error("최신 일정을 먼저 다시 불러와 주세요.");
    tripRefresh.cancel();
    if (viewTrip.source === "remote") {
      try {
        const fresh = await remoteRepository.saveBlock(viewTrip, day, draft, route.blockId, original);
        dispatch({ type: "trip/replace", trip: fresh }, { allowVolatile: true });
      } catch (problem) {
        if (!problem.committed) throw problem;
        back();
        setRefreshPending({ tripId: viewTrip.id, itineraryId: viewTrip.itineraryId });
        setError(problem.message);
        return;
      }
    } else dispatch({ type: "splitBlock/update", tripId: viewTrip.id, dayId: day.id, blockId: route.blockId, draft });
    back();
  };
  const toggleVisit = () => {
    try {
      dispatch({
        type: "visit/toggle",
        tripId: viewTrip.id,
        dayId: day.id,
        activityId: activity.id,
        participantId: viewTrip.userId,
        at: new Date().toISOString(),
      });
      setSheet(null);
    } catch (problem) {
      setError(problem.message);
    }
  };
  const serverTripEnded = (item) => item.end_date < dateKey(now, withTripTimeZone(item, store.tripTimeZones).timeZone);
  const history = [
    ...serverTrips.filter(
      (item) => item.status === "COMPLETED" || serverTripEnded(item),
    ),
    ...trips.filter(
      (item) =>
        item.source === "demo" &&
        (item.status === "completed" || item.endDate < dateKey(now, item.timeZone)),
    ),
  ];
  const otherTrips = remote
    ? serverTrips.filter(
        (item) =>
          item.trip_id !== trip?.id &&
          item.status !== "COMPLETED" &&
          (!item.end_date || !serverTripEnded(item)),
      )
    : trips.filter(
        (item) =>
          item.id !== trip?.id &&
          item.status !== "completed" &&
          (!item.endDate || item.endDate >= dateKey(now, item.timeZone)),
      );
  const selectTrip = (target) =>
    void run(async () => {
      if (remote) {
        dispatch(
          { type: "screen/set", screen: "home" },
          { allowVolatile: true },
        );
        await onSelectTrip?.(target.trip_id ?? target.id);
      } else {
        dispatch({ type: "trip/select", tripId: target.id });
        tab("home");
      }
    });
  const openHistoryTrip = async (target) => {
    const success = await run(async () => {
      const loaded = await remoteRepository.loadHistory(target, user, trips);
      setHistoryTrip(loaded);
      push({ name: "historySchedule" });
    });
    if (!success) setHistoryTrip(null);
  };
  const createTrip = (event) => {
    event.preventDefault();
    try {
      if (!newCity.trim()) throw new Error("여행지를 입력해 주세요.");
      const next = normalizeTrip({
        trip: {
          id: makeId(),
          title: newCity.trim() + " 여행",
          destination: newCity.trim(),
        },
        itinerary: { city: newCity.trim(), days: [] },
        dates: { start: newStart, end: newEnd },
        user: profile,
        participants: [{ id: profile.id, name: "나" }],
        source: "demo",
      });
      dispatch({ type: "trip/start", trip: next });
      setSheet(null);
      tab("schedule");
    } catch (problem) {
      setError(problem.message);
    }
  };
  const RetakeScreen = renderRetake;
  if (retaking && RetakeScreen)
    return (
      <RetakeScreen
        profile={profile}
        onBack={() => setRetaking(false)}
        onComplete={(updates) => {
          try {
            dispatch({ type: "profile/update", profile: updates });
            setRetaking(false);
            tab("profile");
          } catch (problem) {
            setError(problem.message);
          }
        }}
      />
    );
  const tripControls = trip && <TripControls trip={trip} now={now}
    onTimeZoneChange={(timeZone) => dispatch({ type: "trip/timeZone", tripId: trip.id, timeZone })}
    onRefresh={() => void reload()} refreshing={tripRefresh.refreshing || busy} lastUpdated={tripRefresh.lastUpdated}
  />;
  let content;
  if (route.name === "home")
    content = (
      <HomePage
        trip={trip}
        profile={profile}
        tripControls={tripControls}
        now={now}
        onReload={remote ? () => void reload() : undefined}
        onOpenDay={(dayId) => push({ name: "day", dayId })}
        onOpenActivity={(dayId, activityId) =>
          push({ name: "place", dayId, activityId })
        }
        onOpenMap={(dayId) => push({ name: "map", dayId })}
        onCreateTrip={() =>
          remote ? onCreateTrip?.() : setSheet({ name: "newTrip" })
        }
      />
    );
  if (route.name === "schedule" || route.name === "historySchedule")
    content = (
      <>
        {route.name === "historySchedule" && (
          <div className="tm-history-back">
            <button
              type="button"
              className="tm-text-button"
              onClick={() => {
                back();
                setHistoryTrip(null);
              }}
            >
              <Icon name="back" size={19} />
              지난 여행 목록으로
            </button>
          </div>
        )}
        <SchedulePage
          trip={viewTrip}
        tripControls={!historyTrip ? tripControls : null}
          day={day}
          now={now}
          type={type}
          onTypeChange={setType}
          onOpenDay={(dayId) => push({ name: "day", dayId, filter: type })}
          onCreateTrip={() =>
            remote ? onCreateTrip?.() : setSheet({ name: "newTrip" })
          }
        />
      </>
    );
  if (route.name === "day" && day)
    content = (
      <DayDetailPage
        trip={viewTrip}
        day={day}
        filter={route.filter}
        readOnly={Boolean(historyTrip)}
        onEditBlock={(blockId) => push({ name: "splitEditor", dayId: day.id, blockId })}
        onBack={back}
        onEdit={() => push({ name: "board", dayId: day.id })}
        onOpenActivity={(activityId) =>
          push({
            name: "place",
            dayId: day.id,
            activityId,
            filter: route.filter,
          })
        }
        onOpenMap={() =>
          push({ name: "map", dayId: day.id, filter: route.filter })
        }
      />
    );
  if (route.name === "place" && activity)
    content = (
      <PlaceDetailPage
        trip={viewTrip}
        day={day}
        activity={activity}
        readOnly={Boolean(historyTrip)}
        onBack={back}
        onMap={() =>
          push({
            name: "map",
            dayId: day.id,
            activityId: activity.id,
            filter: route.filter,
          })
        }
        onVisit={() => setSheet({ name: "visit" })}
      />
    );
  if (route.name === "map" && day)
    content = (
      <MapPage
        trip={viewTrip}
        day={day}
        filter={route.filter}
        selectedId={route.activityId}
        onSelect={(activityId) =>
          setRoute((current) => ({ ...current, activityId }))
        }
        onBack={back}
        onOpenActivity={(activityId) =>
          push({
            name: "place",
            dayId: day.id,
            activityId,
            filter: route.filter,
          })
        }
        onDayChange={(dayId) =>
          setRoute((current) => ({ ...current, dayId, activityId: null }))
        }
      />
    );
  if (route.name === "board" && day)
    content = (
      <ScheduleBoard
        trip={viewTrip}
        day={day}
        onBack={back}
        onAdd={() => push({ name: "editor", dayId: day.id })}
        onDayChange={(dayId) => setRoute((current) => ({ ...current, dayId }))}
        onSelect={(event) => setSheet({ name: "event", activity: event })}
      />
    );
  if (route.name === "splitEditor" && day)
    content = <SplitBlockEditor key={route.blockId} trip={viewTrip} day={day} blockId={route.blockId} onBack={back} onSave={saveSplitBlock} />;
  if (route.name === "editor" && day)
    content = (
      <ScheduleEditor
        key={route.activityId || "new"}
        trip={viewTrip}
        day={day}
        activity={activity}
        onBack={back}
        onSave={save}
        onSearchPlaces={api.searchPlaces}
      />
    );
  if (["editor", "splitEditor"].includes(route.name) && (!day || day.id !== route.dayId || (route.activityId && !activity)))
    content = <><PageHeader title="일정 편집" onBack={back} /><EmptyState title="편집하던 일정이 변경됐어요">목록에서 새로고침한 뒤 다시 열어 주세요.</EmptyState></>;
  if (route.name === "profile")
    content = (
      <ProfilePage
        profile={profile}
        trip={trip}
        otherTrips={otherTrips}
        onSelectTrip={selectTrip}
        now={now}
        remote={remote}
        onPhotoChange={async (photo) => {
          if (remote) {
            if (!onUpdateProfilePhoto)
              throw new Error("사진 저장을 연결하지 못했어요. 다시 로그인해 주세요.");
            await onUpdateProfilePhoto(photo);
            return;
          }
          dispatch({
            type: "profile/update",
            profile: { photo, localPhoto: true },
          });
        }}
        onRetake={() => (remote ? onRetake?.() : setRetaking(true))}
        onInvite={() => (remote ? onInvite?.() : setSheet({ name: "invite" }))}
        onLogout={() => setSheet({ name: "logout" })}
        onOpenHistory={() => push({ name: "history" })}
        onOpenTrip={() => tab("schedule")}
        onCreateTrip={() =>
          remote ? onCreateTrip?.() : setSheet({ name: "newTrip" })
        }
        onCompleteTrip={() => setSheet({ name: "complete" })}
      />
    );
  if (route.name === "history")
    content = (
      <HistoryPage
        trips={history}
        loading={busy}
        error={error}
        onBack={back}
        onOpenTrip={openHistoryTrip}
      />
    );
  const showNav = ["home", "schedule", "profile"].includes(route.name);
  return (
    <div className="tm-viewport">
      <main className="tm-phone" aria-label="트래블 메이커">
        <div className="tm-content" key={route.name}>
          {content || (
            <div className="tm-empty">
              <p>일정을 찾을 수 없어요.</p>
              <button type="button" onClick={() => tab("home")}>
                홈으로
              </button>
            </div>
          )}
        </div>
        {!remote && showNav && <span className="tm-demo-label">로컬 체험</span>}
        {(error || storageError || refreshPending) && (
          <div className="tm-notice" role="alert">
            <p>{error || storageError || "최신 일정을 다시 불러와 주세요."}</p>
            {refreshPending && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void reload()}
              >
                다시 불러오기
              </button>
            )}
            {storageError && (
              <button
                type="button"
                onClick={() => setSheet({ name: "resetStorage" })}
              >
                기기 저장 초기화
              </button>
            )}
            <button
              className="tm-icon-button"
              type="button"
              aria-label="알림 닫기"
              onClick={() => {
                if (!refreshPending) setError("");
              }}
            >
              <Icon name="close" size={16} />
            </button>
          </div>
        )}
        {pendingInvitationsCount > 0 && showNav && (
          <button
            className="tm-invitation-notice"
            type="button"
            onClick={onOpenInvitations}
          >
            받은 초대 {pendingInvitationsCount}개 확인
          </button>
        )}
        {showNav && (
          <nav className="tm-nav" aria-label="하단 탐색">
            {[
              { name: "home", label: "홈", icon: "home" },
              { name: "schedule", label: "일정", icon: "calendar" },
              { name: "profile", label: "마이페이지", icon: "user" },
            ].map((item) => (
              <button
                type="button"
                key={item.name}
                aria-label={item.label}
                aria-current={route.name === item.name ? "page" : undefined}
                onClick={() => tab(item.name)}
                className={route.name === item.name ? "active" : ""}
              >
                <span>
                  <Icon name={item.icon} size={31} />
                </span>
                <small>{item.label}</small>
              </button>
            ))}
          </nav>
        )}
        {sheet?.name === "event" && (
          <Sheet
            title={sheet.activity.title}
            onClose={() => !busy && setSheet(null)}
          >
            <p className="tm-muted">
              DAY {day.dayNumber} · {sheet.activity.startTime}–
              {sheet.activity.endTime}
            </p>
            {sheet.activity.parallelBlockId && <button type="button" className="tm-sheet-row" onClick={() => {
              push({ name: "splitEditor", dayId: day.id, blockId: sheet.activity.parallelBlockId });
              setSheet(null);
            }}><Icon name="edit" size={21} />분리 일정 묶음 수정</button>}
            {viewTrip.source === "remote" && sheet.activity.parallelBlockId ? (
              <p className="tm-field-note">
                분리 일정의 개별 그룹 수정은 아직 지원되지 않아요. 삭제하면 같은
                시간의 분리 일정 전체가 삭제돼요.
              </p>
            ) : (
              <button
                type="button"
                className="tm-sheet-row"
                onClick={() => {
                  push({
                    name: "editor",
                    dayId: day.id,
                    activityId: sheet.activity.id,
                  });
                  setSheet(null);
                }}
              >
                <Icon name="edit" size={21} />
                일정 수정
              </button>
            )}
            <button
              type="button"
              className="tm-sheet-row tm-danger"
              disabled={busy}
              onClick={() =>
                setSheet({ name: "delete", activity: sheet.activity })
              }
            >
              <Icon name="trash" size={22} />
              일정 삭제
            </button>
          </Sheet>
        )}
        {sheet?.name === "delete" && (
          <Sheet
            title="일정을 삭제할까요?"
            onClose={() => !busy && setSheet(null)}
          >
            <p>
              {sheet.activity.title}
              {viewTrip.source === "remote" && sheet.activity.parallelBlockId
                ? "이 포함된 분리 일정 전체를 삭제해요."
                : " 일정을 삭제해요."}
            </p>
            <div className="tm-confirm-actions">
              <button
                type="button"
                disabled={busy}
                onClick={() => setSheet(null)}
              >
                취소
              </button>
              <button
                type="button"
                className="tm-danger"
                disabled={busy}
                onClick={() => void remove(sheet.activity)}
              >
                {busy ? "삭제 중…" : "삭제"}
              </button>
            </div>
          </Sheet>
        )}
        {sheet?.name === "visit" && activity && (
          <Sheet title="우리의 여행 스탬프" onClose={() => setSheet(null)}>
            <div className="tm-stamp">
              <span>
                <Icon name="check" size={45} />
              </span>
              <h3>{activity.title}</h3>
              <p>
                {activity.visitedAtByParticipant?.[viewTrip.userId]
                  ? "이곳에서의 시간을 기록했어요."
                  : "오늘의 경험을 여행 기록으로 남겨요."}
              </p>
              <small>이 기기에 저장되는 나의 방문 기록이에요.</small>
            </div>
            <button type="button" className="tm-primary" onClick={toggleVisit}>
              {activity.visitedAtByParticipant?.[viewTrip.userId]
                ? "방문 기록 취소"
                : "방문 완료"}
            </button>
          </Sheet>
        )}
        {sheet?.name === "logout" && (
          <Sheet
            title="로그아웃할까요?"
            aboveNav
            onClose={() => setSheet(null)}
          >
            <div className="tm-confirm-actions">
              <button type="button" onClick={() => setSheet(null)}>
                취소
              </button>
              <button
                type="button"
                onClick={() =>
                  void run(async () => {
                    await logoutWithLocalState({
                      remember: () =>
                        dispatch({ type: "screen/set", screen: "login" }),
                      onLogout:
                        onLogout ??
                        (() => window.location.assign("?screen=login")),
                    });
                  })
                }
              >
                로그아웃
              </button>
            </div>
          </Sheet>
        )}
        {sheet?.name === "complete" && (
          <Sheet
            title="여행을 마칠까요?"
            aboveNav
            onClose={() => setSheet(null)}
          >
            <p>일정과 방문 기록을 지난 여행에 보관해요.</p>
            <div className="tm-confirm-actions">
              <button type="button" onClick={() => setSheet(null)}>
                계속 여행하기
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    dispatch({ type: "trip/complete", tripId: trip.id });
                    setSheet(null);
                    push({ name: "history" });
                  } catch (problem) {
                    setError(problem.message);
                  }
                }}
              >
                여행 마치기
              </button>
            </div>
          </Sheet>
        )}
        {sheet?.name === "invite" && (
          <Sheet title="동반자 추가" aboveNav onClose={() => setSheet(null)}>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                try {
                  dispatch({
                    type: "profile/update",
                    profile: {
                      pendingInvites: [
                        ...new Set([
                          ...(profile.pendingInvites ?? []),
                          inviteEmail.trim(),
                        ]),
                      ],
                    },
                  });
                  setInviteEmail("");
                  setSheet(null);
                } catch (problem) {
                  setError(problem.message);
                }
              }}
            >
              <label className="tm-field">
                동반자 이메일
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(event) => setInviteEmail(event.target.value)}
                  required
                  placeholder="friend@example.com"
                />
              </label>
              <p className="tm-field-note">
                로컬 체험에서는 초대 대기 목록에 저장해요. 실제 초대는 로그인한
                여행에서 보낼 수 있어요.
              </p>
              <button type="submit" className="tm-primary">
                초대 대기 목록에 추가
              </button>
            </form>
          </Sheet>
        )}
        {sheet?.name === "newTrip" && (
          <Sheet title="새로운 여행" aboveNav onClose={() => setSheet(null)}>
            <form onSubmit={createTrip}>
              <div className="tm-field">
                <label htmlFor="tm-new-city">여행지</label>
                <input
                  id="tm-new-city"
                  value={newCity}
                  onChange={(event) => setNewCity(event.target.value)}
                  placeholder="함께 떠나고 싶은 도시"
                  required
                />
              </div>
              <div className="tm-time-fields">
                <label className="tm-field">
                  시작일
                  <input
                    type="date"
                    value={newStart}
                    onInput={(event) => setNewStart(event.target.value)}
                    onChange={(event) => setNewStart(event.target.value)}
                    required
                  />
                </label>
                <label className="tm-field">
                  종료일
                  <input
                    type="date"
                    value={newEnd}
                    onInput={(event) => setNewEnd(event.target.value)}
                    min={newStart}
                    onChange={(event) => setNewEnd(event.target.value)}
                    required
                  />
                </label>
              </div>
              <p className="tm-field-note">
                로컬 체험에서는 일정을 직접 추가할 수 있어요.
              </p>
              <button className="tm-primary" type="submit">
                여행 만들기
              </button>
            </form>
          </Sheet>
        )}
        {sheet?.name === "resetStorage" && (
          <Sheet
            title="기기 저장을 초기화할까요?"
            onClose={() => setSheet(null)}
          >
            <p>
              읽을 수 없는 기존 기기 기록을 지우고 현재 화면의 여행을 저장해요.
            </p>
            <div className="tm-confirm-actions">
              <button type="button" onClick={() => setSheet(null)}>
                취소
              </button>
              <button
                type="button"
                onClick={() => {
                  resetStorage();
                  setSheet(null);
                }}
              >
                초기화
              </button>
            </div>
          </Sheet>
        )}
      </main>
    </div>
  );
}
