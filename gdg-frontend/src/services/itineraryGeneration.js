import { generationReadiness } from './generationReadiness.js';

export class GenerationError extends Error {
  constructor(message, { status = 400, code = 'GENERATION_ERROR', details = null } = {}) {
    super(message);
    this.name = 'GenerationError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function checkAbort(signal) {
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
}

function delay(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) { reject(new DOMException('Aborted', 'AbortError')); return; }
    const timer = setTimeout(() => { signal?.removeEventListener('abort', onAbort); resolve(); }, ms);
    const onAbort = () => { clearTimeout(timer); signal?.removeEventListener('abort', onAbort); reject(new DOMException('Aborted', 'AbortError')); };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

function failedJobError(status) {
  const serverMessage = status.error_message || 'AI 일정 생성에 실패했습니다.';
  const message = status.error_code === 'UNSUPPORTED_CITY'
    ? '이 여행지는 아직 일정 생성을 지원하지 않아요. 여행지를 확인해 주세요.'
    : '추천 일정을 완성하지 못했어요. 잠시 후 다시 시도해 주세요.';
  return new GenerationError(message, { status: 500, code: status.error_code || 'GENERATION_FAILED', details: { serverMessage } });
}

export function createItineraryGenerationClient(api) {
  const pendingByTrip = new Map();

  async function pollGenerationJobUntilComplete(tripId, jobId, { onStatusChange, signal, intervalMs = 2000, timeoutMs = 190000 } = {}) {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      checkAbort(signal);
      const status = await api.getGenerationJob(tripId, jobId, { signal });
      checkAbort(signal);
      if (status.status === 'COMPLETED') {
        if (!status.itinerary_id) throw new GenerationError('생성된 일정 ID를 찾지 못했습니다.');
        const detail = await api.getItineraryDetail(tripId, status.itinerary_id);
        checkAbort(signal);
        if (!detail?.itinerary_id) throw new GenerationError('생성된 일정을 불러오지 못했습니다.');
        onStatusChange?.(status);
        return detail;
      }
      onStatusChange?.(status);
      if (status.status === 'FAILED') throw failedJobError(status);
      await delay(intervalMs, signal);
    }
    throw new GenerationError('일정 생성 대기 시간이 초과됐어요. 다시 접속해 진행 상태를 확인해 주세요.', { code: 'GENERATION_TIMEOUT' });
  }

  function startAndPollItineraryGeneration(tripId, payload, options = {}) {
    const pending = pendingByTrip.get(tripId);
    if (pending && !pending.signal?.aborted) return pending.task;
    const task = (async () => {
      const { signal, userId, onStatusChange } = options;
      checkAbort(signal);
      const [trip, profile, invitations] = await Promise.all([
        api.getTripDetail(tripId), api.getMyPreferenceProfile(), api.getSentInvitations(tripId),
      ]);
      checkAbort(signal);
      const readiness = generationReadiness({ trip, profile, invitations, userId });
      if (!readiness.ready) throw new GenerationError(readiness.message, { code: readiness.code, details: readiness.progress });
      // Reconcile other clients before an automatic submission, even for terminal jobs.
      const jobs = await api.getGenerationJobs(tripId);
      checkAbort(signal);
      if (!Array.isArray(jobs)) throw new GenerationError('일정 생성 현황을 다시 불러와 주세요.');
      const running = jobs.find(job => job.status === 'PENDING' || job.status === 'RUNNING');
      const existing = running ?? (options.automatic ? jobs[0] : null);
      if (existing) return pollGenerationJobUntilComplete(tripId, existing.job_id, options);
      if (!readiness.isOwner) throw new GenerationError('여행 방장이 일정을 생성할 때까지 기다려 주세요.', { code: 'OWNER_REQUIRED' });
      const request = readiness.memberCount === 1
        ? { ...payload, conditions: { ...payload?.conditions, companion: '혼자' } }
        : payload;
      let jobId;
      try {
        const created = await api.createGenerationJob(tripId, request);
        checkAbort(signal);
        jobId = created.job_id;
        onStatusChange?.({ job_id: jobId, status: created.status || 'PENDING', progress_percent: 0 });
      } catch (error) {
        checkAbort(signal);
        if (error.status !== 409) throw error;
        const jobs = await api.getGenerationJobs(tripId);
        checkAbort(signal);
        const active = jobs.find(job => job.status === 'PENDING' || job.status === 'RUNNING');
        if (!active) throw error;
        jobId = active.job_id;
        onStatusChange?.(active);
      }
      return pollGenerationJobUntilComplete(tripId, jobId, options);
    })();
    const entry = { task, signal: options.signal };
    pendingByTrip.set(tripId, entry);
    const release = () => { if (pendingByTrip.get(tripId) === entry) pendingByTrip.delete(tripId); };
    task.then(release, release);
    return task;
  }

  return { startAndPollItineraryGeneration, pollGenerationJobUntilComplete };
}
