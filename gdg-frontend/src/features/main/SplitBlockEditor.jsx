import { useState } from "react";
import { PageHeader, EmptyState } from "./ui.jsx";
import { getSplitBlock, validateSplitBlock } from "./model/splitBlock.js";

export default function SplitBlockEditor({ trip, day, blockId, onSave, onBack }) {
  const block = getSplitBlock(day, blockId);
  const [original] = useState(() => block);
  const [draft, setDraft] = useState(() => block ? {
    title: block.title, startTime: block.startTime, endTime: block.endTime, estimatedCost: block.estimatedCost,
  } : {});
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const set = (key, value) => setDraft((previous) => ({ ...previous, [key]: value }));
  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    const result = validateSplitBlock(draft, day, blockId);
    if (!result.valid) { setError(Object.values(result.errors).join(" ")); return; }
    setBusy(true); setError("");
    try { await onSave({ ...draft, title: draft.title.trim(), estimatedCost: Number(draft.estimatedCost) }, original); }
    catch (problem) { setError(problem.message || "분리 일정을 저장하지 못했어요."); }
    finally { setBusy(false); }
  };
  if (!block) return <><PageHeader title="분리 묶음 편집" onBack={onBack} /><EmptyState title="분리 일정이 변경됐어요">목록으로 돌아가 새로고침한 뒤 다시 열어 주세요.</EmptyState></>;
  return <>
    <PageHeader title="분리 묶음 편집" onBack={() => !busy && onBack()} />
    <form className="tm-editor-form" onSubmit={submit}>
      <div className="tm-scroll tm-form-body">
        <p className="tm-editor-date">Day {day.dayNumber} · {day.date}</p>
        <p className="tm-field-note">전체 묶음의 시간과 예상 비용을 함께 바꿔요. 각 그룹의 장소와 참여자는 유지해요.</p>
        <label className="tm-field">묶음 이름<input aria-label="분리 묶음 이름" maxLength={255} value={draft.title} disabled={busy} onChange={(event) => set("title", event.target.value)} /></label>
        <div className="tm-time-fields">
          <label className="tm-field">시작 시간<input aria-label="묶음 시작 시간" type="time" value={draft.startTime} disabled={busy} onInput={(event) => set("startTime", event.currentTarget.value)} onChange={(event) => set("startTime", event.target.value)} /></label>
          <label className="tm-field">종료 시간<input aria-label="묶음 종료 시간" type="time" value={draft.endTime} disabled={busy} onInput={(event) => set("endTime", event.currentTarget.value)} onChange={(event) => set("endTime", event.target.value)} /></label>
        </div>
        <label className="tm-field">묶음 전체 예상 비용 ({trip.currency || "KRW"})<input aria-label="묶음 전체 예상 비용" type="number" min="0" step="1" value={draft.estimatedCost} disabled={busy} onChange={(event) => set("estimatedCost", event.target.value)} /></label>
        <h2 className="tm-split-members-title">함께 편집되는 그룹</h2>
        <ul className="tm-split-members">{block.activities.map((activity) => <li key={activity.id}><strong>{activity.title}</strong><span>{activity.participantLabel}</span></li>)}</ul>
        {error && <p className="tm-form-error" role="alert">{error}</p>}
      </div>
      <div className="tm-footer-action"><button className="tm-primary" disabled={busy} type="submit">{busy ? "저장 중…" : "묶음 변경 저장"}</button></div>
    </form>
  </>;
}
