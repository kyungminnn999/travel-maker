# API 연동 및 무료 지도 선택 계획 보완

검토일: 2026-12-02, Asia/Seoul. 메인 재구현 계획의 서비스 연결·저장소·지도 선택은 이 문서를 우선 적용한다. 사용자 승인 후 프론트 제품 코드를 구현하고 있다.

**최종 범위 제한:** 사용자는 백엔드·AI 코드를 수정할 수 없다고 명시했다. 이 문서에서 제시했던 서버 계약 추가·경로 프록시 신설은 실행 범위에서 제외한다. 아래 '프론트만 수정하는 최종 범위'가 이전의 확장 제안보다 우선한다.

**기획 요구사항 재확인:** 서비스 개요·기능 명세·화면 흐름은 취향 조율, 공통/분리/번갈아 일정, 지도 기반 일정 확인과 수정을 요구한다. 실제 대중교통 환승·운임·시간표·길찾기는 명시하지 않는다. 교통수단 설문을 경로 API 구현 요구로 확대 해석하지 않는다. 지도는 기존 일정의 좌표·순서·참여 그룹을 시각화하며 실제 교통 경로 조회는 선택 확장으로 제외한다.

## 확인한 소스와 검증 수준

| 구분 | 확인한 기준 |
|---|---|
| FE 최신 연동 | kyungminnn999/travel-maker PR #5, main `bce2988b12703780db8f647bb8f0aedaca0b46c0`, 12/2 00:51 반영 |
| 백엔드 | jungminmobile/travelMakerBE, release `70f0108743378457304c8640eff2778b67aef7a4`의 컨트롤러·DTO·AI 연결 코드 |
| AI | HJTN/travel-maker-ai, main `e875959ad1ec6ba4c824fc327e8122007fecedc2`의 schemas.py, api.py, README |
| 재구현 시작점 | 12/1 21시 이전 main `6e4f2d0`, feat/main-rebuild 유지 |

세 저장소의 정적 계약을 확인했다. 배포 백엔드의 /v3/api-docs는 인증 없이 조회하면 HTTP 401이므로 인증된 실서버의 전체 흐름을 검증했다고 간주하지 않는다. 기존 저장소에 남은 gdg-AI 브랜치는 최신 AI 계약의 기준으로 사용하지 않는다.

## 실제 연결 구조

```text
React 메인 화면
  → Firebase Google 로그인 / ID token
  → FE 공통 API 클라이언트 (Bearer, 공통 응답, 401 토큰 갱신 1회)
  → Spring Boot /api/v1
      → DB의 여행·멤버·취향·일정·장소 조회/저장
      → generation-jobs 비동기 작업
          → 비공개 AI 서버 POST /itineraries
          → 결과를 저장하고 itinerary_id 반환
  → 작업 상태 조회 / 일정 상세 조회 / 지도 표시
```

프론트가 Gemini 키를 보유하거나 AI 서버를 직접 호출하지 않는다. PR #5의 인증·전송·API 래퍼를 기준으로 공유 서비스 계층을 연결하며 메인 UI 코드는 새로 작성한다.

| 화면 기능 | 현재 계약 |
|---|---|
| 로그인/프로필 | POST /api/v1/auth/google, GET/PATCH /api/v1/users/me |
| 취향 | GET/PUT /api/v1/users/me/preference-profile |
| 여행/동행 | /api/v1/trips, /trips/{tripId}, invitations 계열 |
| 생성 | POST /trips/{tripId}/generation-jobs → GET /generation-jobs/{jobId} |
| 일정 조회/확정 | GET /trips/{tripId}/itineraries/{itineraryId}, POST .../activate |
| 항목 추가 | POST .../itineraries/{itineraryId}/days/{dayId}/items |
| 항목 수정/삭제 | PATCH/DELETE /trips/{tripId}/itinerary-items/{itemId} |
| 기존 장소 검색 | GET /api/v1/places/search?keyword=... (DB에 등록된 장소 검색) |

API 응답은 {success,data,error}, 프론트↔백엔드 필드는 snake_case 중심이다. 백엔드↔AI는 camelCase다. 변환은 명시적인 어댑터 한 곳에서 처리한다.

## 모델과 저장 전략 변경

- remote 모드는 서버를 원본으로 사용한다. 로컬 저장은 화면 복원·작성 중 초안 등으로 한정한다. 서버 요청 실패를 로컬 성공으로 바꾸지 않는다.
- API/인증 정보가 없는 로컬 개발을 위한 demo 모드는 명시적으로 구분한다. 인증된 실사용 중 임의로 demo 모드로 전환하지 않는다.
- 서버의 trip_id, itinerary_id, day_id, item_id, place.id(UUID)를 유지한다. 화면용 임시 ID를 서버 수정 요청에 사용하지 않는다.
- split 그룹의 부모 item_id와 각 분기 표시 ID를 분리한다. picked_by는 번갈아 일정에서 취향을 제공한 사람이며 함께 가는 사람 전체를 뜻하지 않는다.
- AI의 place.lat/lng는 백엔드에서 place.latitude/longitude로 전달된다. 실제 지도는 이 값을 사용하고 화면 x/y 투영은 제거한다.
- 최신 AI 퀴즈는 q1~q9 및 선택지 문자열 키를 쓴다. 옛 숫자 인덱스 형식을 AI 서버로 그대로 보내지 않는다.
- 날짜는 YYYY-MM-DD를 유지한다. 현재 AI 생성 대상 도시는 도쿄다. 지도 표시를 일본 전체로 지원하는 것과 AI 도시 후보 지원은 구분한다.
- 최신 FE 생성 폴링은 기본 2초/최대 190초, AI 전체 제한 170초, BE 읽기 제한 180초다. 작업 취소/화면 이탈 시 폴링을 해제하고 새로고침 시 기존 job을 재조회한다. 재시도로 중복 작업을 만들지 않는다.
- remote 일정의 날짜/ID가 불완전하면 확인·재조회/재생성을 제공한다. 존재하지 않는 서버 day_id를 만들어 저장하지 않는다. demo 모드에서만 기간에 맞는 빈 날을 생성한다.

## 백엔드 추가 계약이 필요한 부분

다음은 현재 프론트의 제약을 설명하는 목록이며 백엔드 수정 작업을 요청하거나 실행할 목록이 아니다. 기존 API로 지원되지 않는 동작을 서버에 저장했다고 표시하지 않는다.

| 기능 | 확인한 한계와 처리 |
|---|---|
| 외부 검색 장소 저장 | 현재 장소 검색은 DB만 조회한다. 외부 place ID를 내부 place_id(UUID)로 보낼 수 없다. 장소 등록/연결 계약이 필요하다. |
| 일정의 장소·유형·참여자 변경 | 현재 PATCH DTO는 title/start_time/end_time/estimated_cost만 지원한다. 모드·장소·분리 그룹 변경 계약이 추가로 필요하다. |
| 방문 스탬프 | 현재 release 컨트롤러/DTO에서 전용 API가 확인되지 않았다. demo에서는 로컬 기록, remote에서는 지원 여부를 구분한다. |
| 여행 완료 상태 전환 | 현재 여행 PATCH에 status 필드가 없다. 완료 동작의 서버 계약을 협의해야 한다. |

다른 담당자의 백엔드/AI 코드는 변경하지 않는다. 기존 엔드포인트만 사용하고 실제 저장/권한/오류 검증은 인증된 개발 환경에서 수행한다.

## 이번 구현에 필요한 지도

| 후보 | 비용·가입 조건 | 용도와 제한 |
|---|---|---|
| Google Maps Demo Key | 결제정보 없이 발급, 개인 Google 계정과 일별 제한 | 로컬 시연용 지도·마커·Places·Compute Routes. 프로덕션용이 아니고 사용자 사진/리뷰는 제외된다. |
| Leaflet + 일본 국토지리원(GSI) 타일 | 공개 타일, API 키 없음, 출처 표시 | 일본 지도와 자체 마커·동행 경로 표시. 장소 리뷰·검색·길찾기는 별도다. |

현재 요구사항에 필요한 기능은 지도 렌더링, 일정 장소 마커, 장소 선택, 날짜/유형 필터, 일정 순서와 그룹 분리·합류의 연결선이다. 이 연결선은 실제 교통 경로가 아닌 일정의 관계를 표현한다. 별도 경로 조회 API가 없어도 구현할 수 있다.

사용자가 키 발급과 국가 범용성을 추가로 요청해 최종 지도는 Google Maps Demo Key로 확정했다. 약관 동의와 발급을 완료하고 키를 Git에서 제외되는 로컬 환경변수에 설정했다. 장소 검색/위경도는 기존 백엔드 계약을 사용한다. 일본 대중교통 API 미지원만으로 Google 지도를 이번 서비스에 부적합하다고 판단하지 않는다. 두 지도 렌더러를 동시에 구현하지 않는다.

앞서 검토한 NAVITIME 환승과 Geoapify 도보 길찾기는 선택 확장 조사 자료이며 이번 구현의 의존성이 아니다. 서버 프록시나 경로 공급자 가입을 요구하지 않는다. 사용자가 추후 실제 길찾기를 요청하면 지원 지역·비용·브라우저 호출 정책을 별도로 검토한다.

Google 공식 FAQ는 일본 교통사업자를 Routes API의 대중교통 지원 대상에서 제외한다. 이 제한은 지도·마커·일정 연결선 표시를 막는 제한이 아니다. 외부 Google Maps 길찾기 링크는 필요할 때 추가할 수 있는 선택 기능이며 완료 조건에 포함하지 않는다.

Google API 콘텐츠는 Google 지도 모드에서 정책에 맞게 사용한다. place ID 외 응답 전체를 무기한 로컬 저장하는 방식은 사용하지 않는다. 자체 장소 데이터와 공급자 콘텐츠의 출처를 구분한다. Nominatim 공개 서버를 자동완성 검색의 기본 API로 채택하지 않는다.

## 구현 순서 반영

1. Task 1에 API payload/응답 fixture, server/demo 저장소 분리, 서버 ID 보존, snake_case/camelCase 및 split/picked_by 변환 검증을 추가한다.
2. Task 2에 PR #5 Firebase·API 클라이언트·생성 job 계약을 연결한다. UI는 새로 작성하되 기존 인증/다른 팀 API의 계약을 유지한다.
3. Task 3에서 Google Maps Demo Key로 지도·마커·일정 연결선을 구현한다. 별도 길찾기 API 연결은 요구하지 않는다.
4. Task 4/5의 remote 편집·방문·완료는 실제 DTO 지원 범위에 맞추며 미지원 기능을 서버 저장 성공으로 표시하지 않는다.
5. Task 6에서 인증·권한·실패·폴링·실제 저장·지도 무료 한도 초과를 검증한다. 키/계정 발급이나 과금 설정은 자동으로 수행하지 않는다.

## 프론트만 수정하는 최종 범위

- Figma 기반 메인 UI, 화면 이동, 지도 마커·선택·확대, 동행자별 일정 표시, 필터를 재구현한다.
- 기존 Firebase 인증 및 백엔드 조회·추가·수정·삭제 API의 경로와 DTO를 그대로 사용한다. 서버 변경이나 새로운 프록시 구현을 전제하지 않는다.
- 서버가 제공하는 위경도와 공통/분리/번갈아 정보를 화면 모델로 변환한다. API에서 받을 수 없는 위치나 환승 경로를 임의 생성하지 않는다.
- 기존 API가 저장할 수 없는 방문 기록 등은 기기 로컬 기록으로 한정하거나 미지원으로 표시한다. 서버의 완료/수정 결과를 가장하지 않는다.
- 별도 대중교통/도보/차량 경로 API는 이번 필수 구현에서 제외한다. 일정 순서선으로 실제 길찾기를 제공한다고 표시하지 않는다.
- Google Demo Key의 일본 대중교통 미지원은 이번 지도 시각화의 제약이 아니다. 지도·마커·일정 연결선 용도로 선택할 수 있다.
- NAVITIME, Geoapify, 외부 Google Maps 길찾기 링크는 선택 확장이며 현재 완료 조건에 포함하지 않는다.

## 공식 근거

- FE 최신 연동: https://github.com/kyungminnn999/travel-maker/pull/5
- BE: https://github.com/jungminmobile/travelMakerBE
- AI: https://github.com/HJTN/travel-maker-ai
- Google 무료 데모: https://developers.google.com/maps/documentation/javascript/demo-key
- Google 일본 대중교통 제한: https://developers.google.com/maps/faq
- Google 외부 길찾기 URL: https://developers.google.com/maps/documentation/urls/get-started
- GSI 타일: https://maps.gsi.go.jp/development/index.html
- Geoapify 무료 플랜: https://www.geoapify.com/pricing/
- Geoapify 경로: https://apidocs.geoapify.com/docs/routing/routing/
- NAVITIME 무료 플랜: https://api-sdk.navitime.co.jp/api/market/
- Nominatim 제한: https://operations.osmfoundation.org/policies/nominatim/
