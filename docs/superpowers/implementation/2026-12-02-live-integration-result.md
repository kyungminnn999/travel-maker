# Firebase 실제 연동 검증 · 2026-12-02

후속 원인 분석·생성 사전검사·서비스 플로우 결과는 [생성 흐름 수정 보고서](2026-12-02-generation-flow-result.md)에 기록했다. 아래 문서는 당시의 검증 기록이다.


**실 Firebase 로그인·조회, 사진 저장과 원복, 여행 생성·수정·삭제를 확인했다. 일정 생성 API1회는 AI 응답 검증에서 실패해 일정 항목 저장은 미검증이다. 시험 여행은 삭제했고 원래 프로필 사진과 닉네임을 유지했다. 백엔드·AI 코드와 Cloud 설정은 수정하지 않았다. 커밋·푸시하지 않았다.**

## 연결 설정

- KakaoTalk CSV row211(2026-11-27 16:06)의 Cloud Run 주소와 레포 origin/main의 Firebase 프로젝트 ID를 확인했다.
- [기존 배포 프론트](https://travel-maker-nine.vercel.app/)의 공개 웹 번들에서 같은 프로젝트의 Firebase 웹 앱 설정을 복원했다. 관리자/서비스 계정 키를 사용하지 않았다.
- 설정은 git ignore된 `.env.local`, `.env.development.local`에 저장했다. 기존 Maps 설정을 보존했다. 키·토큰은 문서에 기록하지 않는다.
- Firebase가 허용하는 `localhost`를 사용한다. 로컬 CORS403은 프론트의 선택적 Vite `/backend` 개발 프록시로 처리한다. Bearer 인증은 그대로 전달한다. 운영 빌드는 직접 Cloud Run URL을 사용한다.

실 로그인: `http://localhost:5174/` · 로컬 체험: `http://127.0.0.1:5174/?screen=trip`

## 실제 확인 결과

| 확인 | 결과 |
| --- | --- |
| Google OAuth → Firebase → 실제 백엔드 로그인 | 성공 |
| 토큰 프로젝트/Google 제공자/유효기간, 강제 갱신 | 정상 |
| 브라우저 새로고침 뒤 세션 및 사용자 조회 복원 | 성공 |
| 내 프로필·여행·초대 목록, 장소 검색 | 성공. 도쿄 장소8개 조회 |
| 실사 시험 사진 전처리 → 프로필 PATCH → GET 비교 | 동일한12,123자 데이터 URL이 서버에서 복원됨 |
| 원래 사진·닉네임 복구 후 재조회 | 동일함. 마지막 조회에서도 재확인 |
| 본인만 참여하는 임시 여행1개 생성·수정·재조회 | 제목·예산 변경 저장 확인 |
| 기존 일정 생성 API 호출 | 정확히1회, 생성 job1개 접수됨 |
| 생성 작업 완료 상태 | FAILED / GENERATION_FAILED |
| 생성된 일정 목록 | 0개. 실제 일정 항목 PATCH·분리 묶음 저장은 미검증 |
| 임시 여행 DELETE 후 목록/상세 재조회 | 목록에 없으며 상세404. 삭제 확인 |
| 사용자 취향 프로필 | 미등록 상태 유지. 퀴즈 UI 검증 중 저장하지 않음 |

[실제 쓰기 검증 근거](live-integration/approved-write-evidence.json)

## 일정 생성 실패의 확인 범위

검증 조건은 본인1인 여행, 취향 프로필 미등록, 도쿄2일이다. 프론트의 정상 첫 가입 화면은 퀴즈이며, 기존 프론트 API 모듈로 승인된 시험 요청을 보냈다. 개인 취향 프로필을 임의로 만들지 않았다.

서버는 생성 요청을 접수했지만 AI 응답의 `alternate` 일정에 `picked_by`가 없어 `ItineraryResponse` 검증10개에서 실패했다. 오류의 첫 부분은 다음과 같다.

```text
GENERATION_FAILED
10 validation errors for ItineraryResponse
days.0.schedule.0
alternate 일정에는 picked_by 가 필요합니다.
```

이 실패는 프론트가 저장 가능한 itinerary ID를 받기 전 발생했다. 사용자 제한에 따라 생성 API를 다시 호출하거나 백엔드·AI 코드를 수정하지 않았다. 이 조건의 단 한 번 결과이므로 취향 입력을 마친 일반 동행 여행에서도 모두 실패한다고 일반화하지 않는다. 없는 일정을 대신 만들어 실제 저장 성공으로 표시하지 않는다.

시험 ID: trip `baceee06-6c56-47ff-9561-65c9997bdf9a`, job `d13734f6-44e0-41f3-88c3-e29da024ef31`. 해당 여행은 삭제됐다.

## 프론트 검증

사진 수정 후 전체 Node 테스트55/55, lint 오류·경고0, build 성공. 사진36종·기존 저장 일정·3종 모바일 폭은 [실사 사진 교체 보고서](2026-12-02-real-photos-result.md)에 기록했다. 백엔드 checkout과 원래 프론트 clone은 clean이며, 기존 체험 저장본도 복구했다.
