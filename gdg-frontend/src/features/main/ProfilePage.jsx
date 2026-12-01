import { useRef, useState } from "react";
import { Avatar, Icon, Sheet } from "./ui.jsx";
import { dateKey, formatDateRange, getTripDayNumber } from "./model/trip.js";
import { resizeImageToDataUrl } from "../../services/imageUtils.js";

export default function ProfilePage({
  profile,
  trip,
  otherTrips = [],
  onSelectTrip,
  now,
  onPhotoChange,
  onRetake,
  onInvite,
  onLogout,
  onOpenHistory,
  onOpenTrip,
  onCreateTrip,
  onCompleteTrip,
  remote = false,
}) {
  const [photoSheet, setPhotoSheet] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const fileInput = useRef(null);
  const today = dateKey(now, trip?.timeZone);
  const ended = Boolean(trip?.endDate && today > trip.endDate);
  const tripNumber = getTripDayNumber(trip, today);
  const companions =
    trip?.participants.filter((p) => p.id !== trip.userId) ?? [];
  const changePhoto = async (file) => {
    setError("");
    setBusy(true);
    try {
      if (
        file &&
        (!["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
          file.size > 2 * 1024 * 1024)
      )
        throw new Error("2MB 이하의 JPG, PNG, WebP 사진을 선택해 주세요.");
      const photo = file
        ? await resizeImageToDataUrl(file)
        : profile.defaultPhoto || "";
      await onPhotoChange(photo);
      setPhotoSheet(false);
    } catch (problem) {
      setError(problem.message || "사진을 변경하지 못했어요.");
    } finally {
      setBusy(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  };
  return (
    <>
      <div className="tm-scroll tm-profile">
        <h1>마이페이지</h1>
        <div className="tm-profile-person">
          <button
            className="tm-profile-avatar"
            type="button"
            aria-label="프로필 사진 수정"
            onClick={() => setPhotoSheet(true)}
          >
            <Avatar person={profile} size={54} />
            <span>
              <Icon name="edit" size={13} />
            </span>
          </button>
          <div>
            <p>
              <strong>{profile.name || "여행자"}</strong> 님 반가워요!
            </p>
            <small>나의 여행 프로필</small>
          </div>
          <button className="tm-logout" type="button" onClick={onLogout}>
            로그아웃
          </button>
        </div>
        <section className="tm-preference-card">
          <div>
            <h2>
              {profile.preferenceTitle || "나만의 여행 스타일을 찾는 여행자"}
            </h2>
            <button type="button" onClick={onRetake}>
              다시 검사하기 <Icon name="chevron" size={15} />
            </button>
          </div>
          <div className="tm-tag-list">
            {profile.tags?.length ? (
              profile.tags
                .slice(0, 4)
                .map((tag) => <span key={tag}>{tag}</span>)
            ) : (
              <span>취향을 등록해 보세요</span>
            )}
          </div>
        </section>
        <section className="tm-section">
          <div className="tm-section-heading">
            <h2>함께하는 동반자</h2>
            <button type="button" className="tm-purple" onClick={onInvite}>
              동반자 추가 ＋
            </button>
          </div>
          <div className="tm-profile-companions">
            {companions.map((person) => (
              <div key={person.id}>
                <Avatar person={person} size={30} />
                <span>
                  <strong>{person.name}</strong>
                  <small>{person.interests || "함께 여행하는 동반자"}</small>
                </span>
              </div>
            ))}
          </div>
          {!companions.length && (
            <p className="tm-muted">동반자를 초대해 취향을 함께 나눠 보세요.</p>
          )}
          {profile.pendingInvites?.map((email) => (
            <p className="tm-pending" key={email}>
              {email}
              <span>초대 대기</span>
            </p>
          ))}
        </section>
        <section className="tm-section">
          <div className="tm-section-heading">
            <h2>{ended ? "여행의 기록" : "진행 중인 여행"}</h2>
            <button type="button" className="tm-purple" onClick={onCreateTrip}>
              새 여행 ＋
            </button>
          </div>
          {trip ? (
            <>
              <button
                className="tm-profile-trip"
                type="button"
                onClick={onOpenTrip}
              >
                <div>
                  <h3>{trip.title}</h3>
                  <p>{formatDateRange(trip.startDate, trip.endDate)}</p>
                  <small>
                    동행인 {Math.max(0, trip.participants.length - 1)}명과 함께{" "}
                    <i />{" "}
                    {today < trip.startDate
                      ? "여행 예정"
                      : ended
                        ? "여행의 기록"
                        : tripNumber
                          ? "여행 " + tripNumber + "일차"
                          : "일정 준비 중"}
                  </small>
                </div>
                <Icon name="chevron" size={19} />
              </button>
              {trip.source === "demo" && (
                <button
                  className="tm-complete-trip"
                  type="button"
                  onClick={onCompleteTrip}
                >
                  여행 마치고 기록 보관하기
                </button>
              )}
            </>
          ) : (
            <button className="tm-outline" type="button" onClick={onCreateTrip}>
              새 여행 만들기 <Icon name="plus" size={17} />
            </button>
          )}
        </section>
        {otherTrips.length > 0 && (
          <section className="tm-section">
            <div className="tm-section-heading">
              <h2>다른 여행</h2>
            </div>
            <div className="tm-other-trips">
              {otherTrips.map((other) => (
                <button
                  type="button"
                  className="tm-profile-trip"
                  onClick={() => onSelectTrip(other)}
                  key={other.id ?? other.trip_id}
                >
                  <div>
                    <h3>
                      {other.title ||
                        (other.city ?? other.destination) + " 여행"}
                    </h3>
                    <p>
                      {formatDateRange(
                        other.startDate ?? other.start_date,
                        other.endDate ?? other.end_date,
                      )}
                    </p>
                  </div>
                  <Icon name="chevron" size={18} />
                </button>
              ))}
            </div>
          </section>
        )}
        <button
          className="tm-history-link"
          type="button"
          onClick={onOpenHistory}
        >
          <span>
            <strong>지난 여행</strong>
            <small>함께 다녀온 여행과 일정을 다시 확인해요.</small>
          </span>
          <Icon name="chevron" size={18} />
        </button>
        <p className="tm-local-note">
          {remote
            ? "사진은 계정에 저장되고, 방문 기록은 이 기기에 저장돼요."
            : "체험 모드의 사진과 방문 기록은 이 기기에 저장돼요."}
        </p>
      </div>
      <input
        ref={fileInput}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="tm-file-input"
        aria-label="프로필 사진 파일"
        disabled={busy}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void changePhoto(file);
        }}
      />
      {photoSheet && (
        <Sheet
          title="프로필 사진 수정"
          aboveNav
          onClose={() => {
            if (!busy) setPhotoSheet(false);
          }}
        >
          <button
            className="tm-sheet-row"
            type="button"
            disabled={busy}
            onClick={() => fileInput.current?.click()}
          >
            앨범에서 사진 선택
          </button>
          <button
            className="tm-sheet-row"
            type="button"
            disabled={busy}
            onClick={() => void changePhoto(null)}
          >
            기본 이미지로 변경
          </button>
          <button
            className="tm-sheet-row"
            type="button"
            disabled={busy}
            onClick={() => setPhotoSheet(false)}
          >
            취소
          </button>
          {error && (
            <p className="tm-form-error" role="alert">
              {error}
            </p>
          )}
          {busy && <p role="status">사진을 저장하고 있어요…</p>}
        </Sheet>
      )}
    </>
  );
}
