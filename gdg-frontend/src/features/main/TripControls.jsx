import { useState } from "react";
import { Sheet } from "./ui.jsx";
import { localClock, timeZoneChoices, timeZoneLabel } from "./model/timeZone.js";

export default function TripControls({ trip, now, onTimeZoneChange, onRefresh, refreshing, lastUpdated }) {
  const [open, setOpen] = useState(false), [query, setQuery] = useState("");
  const [selected, setSelected] = useState(trip.timeZone), [error, setError] = useState("");
  const choices = open ? timeZoneChoices(query) : [];
  const save = () => {
    try { onTimeZoneChange(selected); setOpen(false); }
    catch (problem) { setError(problem.message || "시간대를 저장하지 못했어요."); }
  };
  return <div className="tm-trip-controls">
    <div className="tm-trip-control-buttons">
      <button type="button" className="tm-zone-trigger" aria-label="여행지 시간대 선택" title={timeZoneLabel(trip.timeZone, now)} onClick={() => { setSelected(trip.timeZone); setQuery(""); setError(""); setOpen(true); }}>
        {timeZoneLabel(trip.timeZone, now).split(" · ")[0]} 시간 <span aria-hidden="true">⌄</span>
      </button>
      <button type="button" className="tm-refresh-button" aria-label="동행 일정 새로고침" title="동행 일정 새로고침" disabled={!onRefresh || refreshing} onClick={onRefresh}>
        <span aria-hidden="true">↻</span>
      </button>
    </div>
    <small>현지 {localClock(now, trip.timeZone)}</small>
    <small role="status">{refreshing ? "일정을 불러오는 중…" : lastUpdated ? localClock(new Date(lastUpdated), trip.timeZone) + " 갱신" : ""}</small>
    {open && <Sheet title="여행지 시간대" onClose={() => setOpen(false)}>
      <p className="tm-field-note">여행 날짜와 입력한 일정 시각은 그대로 두고, 현지의 오늘과 현재 일정을 계산해요. 선택은 이 기기의 여행별 설정으로 저장돼요.</p>
      <label className="tm-zone-search">도시 또는 시간대 검색
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="서울, 뉴욕, Europe/Paris" />
      </label>
      <p className="tm-zone-current">선택: {timeZoneLabel(selected, now)}</p>
      <div className="tm-zone-choices" aria-label="시간대 검색 결과">
        {choices.slice(0, 30).map((zone) => <button key={zone} type="button" aria-pressed={selected === zone} onClick={() => setSelected(zone)}>
          <strong>{timeZoneLabel(zone, now)}</strong><small>{zone}</small>
        </button>)}
        {!choices.length && <p>일치하는 시간대가 없어요. 도시의 영문 이름으로도 검색할 수 있어요.</p>}
      </div>
      {choices.length > 30 && <p className="tm-field-note">30개를 표시했어요. 검색하면 더 정확히 찾을 수 있어요.</p>}
      {error && <p role="alert" className="tm-form-error">{error}</p>}
      <button type="button" className="tm-primary tm-zone-save" onClick={save}>이 시간대로 적용</button>
    </Sheet>}
  </div>;
}
