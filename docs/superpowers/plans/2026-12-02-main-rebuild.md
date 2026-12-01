# Travel Maker Main Rebuild Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Figma 기준 S11~S15와 마이페이지를 새로 구현하고 실제 지도를 포함하여 로컬에서 조작·저장할 수 있게 한다.

**Architecture:** 기준 시각 직전 커밋에서 `src/features/main`을 새로 작성한다. MainApp/useMainTrip이 정규화한 Trip을 관리하고 각 화면에 props와 콜백으로 전달한다. 기존 App.jsx는 S10 진입 및 재검사·초대·로그아웃 연결을 담당한다.

**Tech Stack:** React 19, JavaScript, Vite 8, 일반 CSS, Google Maps JavaScript API, Node 표준 테스트, Oxlint.

**Spec:** `docs/superpowers/specs/2026-12-02-main-rebuild-design.md`

**Status:** 로컬 구현·검증 완료. 최종 지도는 Google Maps Demo Key다. 아래 체크리스트는 구현 전 원계획의 기록이며, 실제 완료 동작·검증 결과·계획 변경과 실서버 미검증 범위는 [구현 결과](../implementation/2026-12-02-main-rebuild-result.md)를 기준으로 확인한다.

**API/지도 보완:** [2026-12-02-api-integration-and-map-options.md](2026-12-02-api-integration-and-map-options.md)를 함께 읽는다. 새 PR #5 및 별도 BE/AI 계약에 따라 remote 모드에서는 서버를 원본으로 사용한다. 이 문서의 로컬 저장은 demo/초안 복원에 적용하고, 지도 공급자는 무료 조건과 Google Demo Key 대안을 반영해 확정한다.

**프론트 한정:** 백엔드/AI 변경 및 신규 서버 프록시가 필요한 작업은 제외한다. 기존 API에서 지원되는 동작만 연동한다. 지도 필수 범위는 장소·일정 순서·공통/분리/번갈아 시각화다. 대중교통 환승, 운임·시간표, 실제 길찾기는 기획상 필수가 아니므로 별도 경로 API를 이번 구현에 포함하지 않는다.

## Global Constraints

- 기준 시각: 2026-12-01 21:00 Asia/Seoul. 시작 커밋: `6e4f2d0debc72297c5e24ced188e6889ec8e9669`.
- 로컬 클론 `travel-maker-main-rebuild`, 브랜치 `feat/main-rebuild`. origin/main은 참고 자료로 사용한다.
- React, JavaScript, 일반 CSS 유지. 현재 TripHome 구현을 복사하거나 이름만 바꾸어 사용하지 않는다.
- 사용자는 Arc로 Figma를 확인하도록 지정했다. 이미 열린 파일을 활용하며 편집 권한을 추가 요청하지 않는다.
- 별도 코드 스타일 요구는 없다. 화면/상태/지도/저장 책임을 분리하고 의미 있는 함수 이름을 사용한다.
- 여행지 타임존 Asia/Tokyo, 날짜 YYYY-MM-DD, 시각 HH:mm, 저장 schemaVersion: 1.
- 하단 탐색은 홈/일정/마이페이지 3개다. S15는 일정 상세와 방문 완료 상태에서 연결한다.
- 지도 타일은 보이는 영역만 요청하고 저작자 표시를 유지한다. 길찾기 API 없이 실제 도보 안내를 구현했다고 표시하지 않는다.
- 로컬 구현까지 진행한다. 원격 push, main 병합, 배포는 포함하지 않는다.

## Review Focus

1. 비어 있거나 잘못된 AI 일정, 누락된 좌표가 있어도 홈/목록은 정상 출력되어야 한다 — Task 1/3.
2. 날짜 경계·여행 전/후·분리 일정의 동시간대 처리가 여행 일차/현재 일정과 일치해야 한다 — Task 1/2.
3. 편집·삭제·필터·방문 기록이 홈/목록/지도에 함께 반영되어야 한다 — Task 2/3/4.
4. 새로고침, 저장 용량 부족, 손상된 JSON, 프로필 사진 교체 시 데이터 유실을 숨기지 않아야 한다 — Task 1/5.
5. 좁은 화면과 키보드에서 시트·지도 확대·하단 탐색의 포커스와 닫기가 정상 동작해야 한다 — Task 3/5/6.

## File Structure

```text
gdg-frontend/src/features/main/
  MainApp.jsx                    # 메인 레이아웃과 화면 전환
  HomePage.jsx                   # 홈 요약과 오늘 일정
  SchedulePage.jsx               # 날짜 목록과 유형 필터
  DayDetailPage.jsx              # 타임라인·장소 상세·방문 기록
  ScheduleEditor.jsx             # 추가·수정·삭제 시트
  ProfilePage.jsx                # 마이페이지와 사진 변경
  HistoryPage.jsx                # 지난 여행 목록과 상세
  TripMap.jsx                    # 실제 지도와 장소 선택
  main.css                       # 메인 스타일과 디자인 토큰
  useMainTrip.js                 # 상태와 저장소 연결
  model/trip.js                  # 데이터 정규화·선택·검증
  model/tripReducer.js           # 일정 변경 액션
  model/trip.test.js
  model/tripReducer.test.js
  data/tripRepository.js         # 로컬 저장
  data/tripRepository.test.js
  data/localPlaces.js            # 장소 검색용 카탈로그
```

기존 파일 변경: `src/App.jsx`, `src/App.css`, `package.json`, `package-lock.json`, `public/assets/main/*`, `README.md`.

## Task 1: 데이터 모델과 로컬 저장

**Files:** model/trip.js, model/tripReducer.js, data/tripRepository.js, data/localPlaces.js와 해당 테스트를 생성한다.

**Interfaces:**
- `normalizeTrip({itinerary, dates, participants, user, travelDetails}, createId): Trip`
- `selectDay(trip, now): Day|null`, `selectCurrentEvents(day, now, timeZone, participantId): {previous:Activity[],current:Activity[],next:Activity[]}`
- `filterActivities(activities, type): Activity[]`
- `validateActivity(draft, day, editingId): {valid, errors}`
- `tripReducer(state, action): MainState`; 액션은 여행 선택/시작/완료, 일정 추가/수정/삭제, 본인의 방문 기록 전환, 프로필 변경, 마지막 화면 저장이다.
- `createTripRepository(storage): {load(), save(snapshot), clear()}`; snapshot은 `{schemaVersion:1, profile, activeTripId, trips, lastScreen}`다.
- `searchLocalPlaces(query): Place[]`; Place는 `{id,title,location,description,image}`다.

- [ ] RED: 빈/잘못된 입력, split 가지, 유형 누락, 참여자 불일치, 좌표 누락, 여행 전/중/후, 날짜 경계를 검증한다.
- [ ] RED: 5일 기간에 3일 응답이면 빈 날 2개 추가, 2일 기간에 3일 응답이면 확인 불가 오류, 분리 그룹은 같은 parallelBlockId/다른 groupId, 본인 방문만 달성률에 반영됨을 검증한다.
- [ ] RED: 같은 참여자의 시간 중복, 서로 다른 분리 그룹의 동시간대, 종료<=시작, 빈 이름, 시간순 정렬을 검증한다.
- [ ] RED: 저장 복원, 손상된 JSON, 다른 schemaVersion, storage 예외를 검증한다.
- [ ] `node --test src/features/main/model/*.test.js src/features/main/data/*.test.js`로 미구현에 따른 FAIL을 확인한다.
- [ ] JSDoc으로 데이터 계약을 정의하고 정규화/선택 함수/reducer/repository를 구현한다. 화면 좌표 x/y를 위경도로 해석하지 않는다.
- [ ] 같은 명령으로 PASS를 확인한다.

## Task 2: 메인 화면과 온보딩 연결

**Files:** MainApp.jsx, HomePage.jsx, SchedulePage.jsx, useMainTrip.js, main.css 생성. App.jsx와 package.json 수정.

**Interfaces:**
- `MainApp({initialTrip,onLogout,onRetake,onInvite})`는 공유 상태와 홈/일정/프로필 화면을 관리한다.
- `HomePage({trip,day,currentEvents,onOpenDay,onOpenActivity,onCreateTrip})`; trip이 없으면 새 여행 진입을 표시한다.
- `SchedulePage({trip,type,onTypeChange,onOpenDay})`
- `useMainTrip(initialTrip): {trip,profile,trips,completedTrips,dispatch,storageError}`; trip은 활성 여행이 없으면 null이다.

- [ ] Arc의 Figma에서 각 프레임을 확대해 393px 기준 배치·글꼴·색상·원본 자산을 기록한다. 기존의 완전히 일치하는 자산을 재사용한다.
- [ ] RED: 홈/목록이 같은 변경 결과를 참조하고 필터가 실제 activities를 바꾸는지 검증한다.
- [ ] 메인 레이아웃, 홈, 일정 목록, 하단 3개 탭을 새로 구현한다. 공유 상태는 hook 한 곳에 둔다.
- [ ] S10의 onStart로 현재 편집된 일정을 정규화해 전달한다. 직접 보기와 정상 진입을 같은 모델에 연결한다.
- [ ] App.jsx에서 여행 날짜·동행 유형·교통·예산·템포를 보관하고 profile-retake 모드에서 기존 답변으로 재검사한 후 프로필로 복귀한다. 일정·방문 기록은 유지한다.
- [ ] lastScreen에 따른 재접속, 새 여행 추가 시 기존 여행 보존, 본인 기준 현재 일정, 활성 여행 없는 화면을 연결한다.
- [ ] `test:main` 스크립트를 추가하고 브라우저에서 S10→메인, 탭 전환, 유형별 필터를 검증한다.

## Task 3: 실제 지도

**Files:** TripMap.jsx 생성. HomePage.jsx, main.css, package.json/package-lock.json 수정. 날짜 상세 연결은 Task 4에서 진행한다.

**Interface:** `TripMap({activities,selectedActivityId,onSelectActivity,expanded,onExpandedChange,onPickLocation})`; onPickLocation이 있을 때만 지도 클릭으로 장소 좌표를 선택한다.

- [ ] Google Maps Demo Key와 @googlemaps/js-api-loader를 사용하고 lockfile에 고정한다. 사용자 추가 지시에 따라 지도의 국가 제한과 길찾기 호출은 두지 않는다.
- [ ] RED: 무효 좌표 제외, 날짜/유형/참여자에 따른 마커·경로, 0개/1개 장소 처리를 검증한다.
- [ ] 지도 이동·마커 선택·그룹별 polyline·합류점·전체 보기·확대/축소를 구현한다.
- [ ] 카탈로그 밖 장소의 좌표를 직접 선택하는 모드를 구현한다. 이름만 있는 장소를 임의 좌표로 표시하지 않는다.
- [ ] 지도 해제 시 마커·선·리스너·ResizeObserver를 정리하고 크기 변경을 반영해 StrictMode 재마운트의 중복을 방지한다.
- [ ] 위치 정보 없음, 타일 요청 실패, 지도 재시도를 구현하고 일정 목록은 계속 사용할 수 있게 한다.
- [ ] 정상·빈 상태·단일 장소·분리 일정·날짜 변경·편집 후 갱신·StrictMode 재마운트를 검증한다. 반복 자동 검증에는 로컬 타일 대체 데이터를 사용한다.

## Task 4: 상세·편집·방문 기록

**Files:** DayDetailPage.jsx, ScheduleEditor.jsx 생성. model/trip.js, tripReducer.js, 테스트, main.css 수정.

**Interfaces:**
- `DayDetailPage({trip,day,onEdit,onToggleVisit,onSelectActivity})`
- `ScheduleEditor({day,activity,onSave,onDelete,onClose})`

- [ ] RED: 추가/수정/삭제/방문 완료·취소가 모든 화면의 데이터에 반영되고, 검증 실패 시 원본이 바뀌지 않는지 확인한다.
- [ ] 타임라인, 장소 상세, 지도 연결, 일정 선택 시 수정/삭제 시트, + 버튼의 추가 화면을 새로 구현한다.
- [ ] Task 3의 TripMap을 상세 화면과 연결하고 마커 선택과 장소 상세의 선택 상태를 맞춘다.
- [ ] 장소 카탈로그 검색, 결과 없음 안내, 직접 입력, 시간/참여자/유형 입력을 구현한다.
- [ ] 저장 전에 검증하고 시간순으로 정렬한다. 취소 시 작성 중인 변경을 버린다.
- [ ] 장소별 방문 완료/취소와 날짜별 달성률을 구현한다. 분리 그룹의 방문 기록을 각각 관리한다.
- [ ] 브라우저에서 추가→홈/목록/지도, 수정→필터/정렬, 삭제→마커 제거, 방문→새로고침 복원을 검증한다.

## Task 5: 프로필·사진·지난 여행

**Files:** ProfilePage.jsx, HistoryPage.jsx 생성. 저장소/hook/모델 테스트, main.css 수정.

**Interfaces:**
- `ProfilePage({profile,trip,trips,onSelectTrip,onCompleteTrip,onPhotoChange,onRetake,onInvite,onLogout,onOpenHistory})`; 활성 여행 없이도 프로필/지난 여행을 표시한다.
- `HistoryPage({trips,onOpenTrip,onBack})`

- [ ] RED: 여행 완료 시 이력 보관, 프로필 변경, 저장 실패를 성공으로 처리하지 않는지 검증한다.
- [ ] Google 사진을 초기값으로 사용하고 사진 선택·미리보기·기본 사진 복원을 구현한다. JPEG/PNG/WebP, 2MiB 제한과 저장 실패를 처리한다.
- [ ] 사진 시트를 탐색 바 위에 배치하고 Escape·배경·취소로 닫으며 호출한 버튼으로 포커스를 돌려준다.
- [ ] 진행 여행 카드의 완료 확인→지난 여행 상세, 저장된 완료 여행 목록/빈 상태를 구현한다. 완료 시 방문 기록을 자동으로 채우지 않는다.
- [ ] add-companion 모드로 이메일 입력→초대 대기 저장→마이페이지 복귀를 연결한다. 서버 발송이나 AI 재생성을 성공 처리하지 않는다.
- [ ] 재검사 시 세부 답변/일정/방문 유지, 로그아웃 후 login 진입, 재로그인 시 활성 여행 이어가기를 브라우저에서 확인한다.

## Task 6: 로딩 변경과 최종 검증

**Files:** App.jsx, App.css, README.md 수정. public/assets/main/에 디자인 원본 자산 추가.

- [ ] Figma 원본 자산과 배치에 맞춰 AI 로딩 이미지를 새로 연결하고 화면 높이에 맞게 배치한다.
- [ ] AI 요청의 미완료/성공/실패 상태와 화면 전환을 맞추고 실패 시 재시도·돌아가기를 제공한다.
- [ ] 320/393/430px 폭과 짧은 화면에서 대상 화면·시트·지도·키보드 조작을 확인한다.
- [ ] Arc의 Figma와 로컬 화면을 비교해 동적 지도 내용을 제외한 자산·텍스트·간격·모서리·색상을 조정한다.
- [ ] `npm run test:main`, `npm run lint`, `npm run build` 결과를 기록한다.
- [ ] 기존 S01~S10의 정상 흐름을 확인하고 README에 실행법·직접 보기·로컬 저장·지도 범위를 적는다.
- [ ] 로컬 URL, 변경 파일, 검증 결과, 남아 있는 서버 연동 경계를 사용자에게 보고한다.

## 실행 방법

로컬 구현을 완료했다. 변경은 feat/main-rebuild의 로컬 미커밋 상태로 유지한다. 실제 인증 환경의 서버 저장 검증과 원격 통합은 이번 완료 주장에 포함하지 않는다.
