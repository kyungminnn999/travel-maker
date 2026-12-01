# Generation prerequisites and service flow implementation plan

> Use superpowers:executing-plans inline in existing feat/main-rebuild. User now authorizes commit and push of the frontend work after verification.

**Goal:** Explain the picked_by failure, prevent generation with absent/incomplete preferences, and verify the service flow before pushing the frontend branch.
**Architecture:** Pure readiness helper shared by UI and a testable generation client factory. Revalidate current members/profile/invitations immediately before creating a job. Keep generated response fields server-owned; manual retries and resume existing jobs remain distinct from automatic first generation.
**Tech Stack:** Existing React19, Firebase13, JavaScript/CSS, Node test runner. No new dependency. Backend and AI read-only.
**Spec:** User request 2026-12-02 plus .claude/docs/user-flow.md (S03 quiz → S05 survey → S08 everyone ready → S10 confirm → S11 main).

## Review focus
- Empty, lodging-only, partial and legacy profiles must not be mistaken for generation-ready.
- Every active member and pending invitation must be ready; stale UI cannot bypass the check.
- Failed jobs and returning from S09 must not automatically create another paid generation job.
- Duplicate starts, cancellation, completed status before detail hydration, and raw upstream stack text must not break UI state.
- Existing remote changes, local env secrets and test account records must be preserved during commit/push.

### Task 1: Diagnose and fix generation preconditions
- [x] Trace exact backend request mapper and AI build_profile/schema/hydration functions read-only.
- [x] Reproduce empty profile unsatisfiability and alternate picked_by validation; show a complete quiz enables a valid common item.
- [x] Add failing tests for readiness, fresh preflight zero writes, single-flight start, cancellation and friendly failed-job reporting.
- [x] Implement pure generation helpers/client and wire existing API wrapper and UI guards, incomplete-quiz resume, failed-job recovery without auto retry.
- [x] Run full suite/lint/build and actual App HTTP-double tests.

### Task 2: Service flow and delivery
- [x] Verify S02–S15 in normal order with isolated test records; distinguish actual server and local HTTP-double evidence. Clean test trips and restore photo/device state.
- [x] Preserve all authorized prior frontend work in a commit; integrate latest origin/main without discarding remote changes.
- [x] Run one fresh independent final review, fix important findings with regressions, then final checks.
- [x] Push feat/main-rebuild, verify remote SHA, report exact live-service limits and branch link. Source commit 474d3d7 matched the remote branch after push; delivery notes are included in a follow-up documentation commit.

Live limitation: actual Firebase entry/quiz guard checked read-only. New real quiz/profile persistence was not performed while the user choice was unanswered; no new real generation success is claimed.
