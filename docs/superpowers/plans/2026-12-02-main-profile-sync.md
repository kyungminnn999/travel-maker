# Main profile sync implementation plan

> **For agentic workers:** Use superpowers:executing-plans inline. Keep the existing isolated `feat/main-rebuild` workspace and uncommitted local result.

**Goal:** 최신 퀴즈 규격과 서버 프로필 사진 저장을 프론트에 반영하고 메인의 남은 작업을 보고한다.

**Architecture:** 최신 main의 퀴즈 변환 구간만 가져온다. App의 기존 사용자 상태와 travelApi의 PATCH를 MainApp에 연결하고 서버 모드의 사진은 부모 사용자 응답을 기준으로 표시한다.

**Tech Stack:** React 19, JavaScript, CSS, Vite, Node test runner. 의존성 추가 없음.

**Spec:** `docs/superpowers/specs/2026-12-02-main-profile-sync-design.md`

## Global Constraints
- 프론트만 수정한다. 백엔드·AI·API 계약은 그대로 사용한다.
- 기존 코드와 로컬 개선 사항을 보존하며 커밋·푸시하지 않는다.
- 사진은 서버 성공 응답 후 적용한다. 실패한 저장을 성공으로 표시하지 않는다.
- 추가 기능은 구현하지 않고 보고한다.

## Review Focus
- 구버전 취향 응답과 새 영문 응답 모두 재검사 선택으로 복원되는가.
- 서버 사진 변경 후 새로고침·재검사에서 이전 기기 사진으로 돌아가지 않는가.
- 사진 API 실패/저장 중 조작에서 기존 사진이 유지되는가.
- 사진 저장에 localStorage 성공이 필요하지 않은가.
- 체험 모드가 서버 API를 호출하지 않는가.

### Task 1: Quiz adapter
Files: `src/services/itineraryAdapter.js`, `src/services/itineraryAdapter.test.js`, `package.json` (all relative to gdg-frontend).
Interfaces: `buildPreferenceAnswers`, `parsePreferenceSelections`, `extractPreferenceTags` keep their signatures.
- [x] Write roundtrip, legacy restoration, and translated tag tests; run `node --test src/services/itineraryAdapter.test.js` and observe RED.
- [x] Apply only PR #6 quiz changes, preserving local adapter additions; run the same command and `npm test` for GREEN.

### Task 2: Account photo
Files: `src/App.jsx`, `src/features/main/MainApp.jsx`, `ProfilePage.jsx`, `model/tripReducer.js`, `model/profile-cache.test.js`.
Interfaces: new `MainApp.onUpdateProfilePhoto(photo: string): Promise<User>` uses the existing `updateMyProfile({nickname, profileImageUrl})` API. No backend change.
- [x] Write a stale-cache restoration regression and observe RED. In isolated QA, upload a file through the current App and verify the expected PATCH is missing before implementation.
- [x] Connect App → MainApp → ProfilePage, retain demo local writes, prefer server photo in remote mode, set reset value to empty string, and update storage copy.
- [x] Verify server success, HTTP error with unchanged avatar, reset, persisted photo after reload, legacy-cache precedence, and quota-independent account photo upload using actual App + local HTTP mock. Restore test-only state.
- [x] Run `npm test`, `npm run lint`, `npm run build`, and `git diff --check`.

### Task 3: Audit and report
Files: follow-up result under `docs/superpowers/implementation/` and a dated update note in the historical comparison.
- [x] Inspect S11–S15 plus profile/history against existing API boundaries.
- [x] Report frontend work separately from requirements that existing APIs cannot persist.
- [x] Review this task's incremental diff, resolve important findings, and report verification limits.
