# Travel Maker 프론트엔드

React · JavaScript · Vite · 일반 CSS로 구현한 여행 취향 조율 서비스입니다.

## 로컬 실행

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 5174
```

- 메인 미리보기: http://127.0.0.1:5174/?screen=trip
- 로그인 화면: http://127.0.0.1:5174/?screen=login
- Firebase 설정이 없으면 기본 주소에서도 로컬 체험 화면을 표시합니다.
- `?screen=trip`은 명시적인 로컬 체험입니다. 로그인한 서비스의 서버 오류를 체험 데이터로 바꾸지 않습니다.

## Google 지도

`.env.example`을 참고하여 Git에 포함되지 않는 `.env.local`을 설정합니다.

```dotenv
VITE_GOOGLE_MAPS_API_KEY=발급받은_키
VITE_GOOGLE_MAPS_MAP_ID=DEMO_MAP_ID
```

현재 로컬에는 사용자가 승인한 Google Maps Demo Key가 설정되어 있습니다. 키는 저장소에 포함하지 않습니다. 이 키는 결제정보 없이 사용하는 프로토타입 전용이며, 일별 한도에 도달하면 요청이 중지됩니다. 배포용 키와는 구분해야 합니다.

- 지도 이동·확대·축소·전체 보기·날짜 변경·마커 선택을 지원합니다.
- 서버가 제공하는 장소의 실제 위경도로 마커를 표시합니다.
- 참여자별 일정 순서에 따라 연결선을 그리고, 분리 그룹의 다음 공통 장소를 합류점으로 표시합니다.
- 연결선은 일정의 관계를 나타내며 도로·도보·대중교통 길찾기가 아닙니다. 경로 조회 API는 호출하지 않습니다.
- 지도에는 국가 제한을 두지 않습니다. 로컬 예시는 현재 AI 카탈로그에 맞춘 도쿄 일정입니다.
- 위치가 없는 항목은 목록에 유지하며 지도에서는 제외합니다. Google 출처 표시는 유지합니다.

공식 문서: [Maps Demo Key](https://developers.google.com/maps/documentation/javascript/demo-key), [Maps JavaScript API](https://developers.google.com/maps/documentation/javascript/overview).

## 화면과 데이터

새 메인 기능은 `src/features/main/`에 있습니다. 기존 `TripHome`은 사용하지 않습니다.

- S11 홈: 여행지 현지 날짜 기준 이전·현재·다음 일정, 동행자, 지도, 수동 일정 새로고침, 시간대 선택.
- S12–S13 일정: 날짜별 카드, 공통/분리/번갈아 필터, 타임라인·장소 상세·추천 이유.
- S14 편집: 장소 검색, 시간·유형·참여자 입력, 추가·수정·삭제, 시간 중복 검증.
- 분리 묶음 편집: 상세·시간표에서 부모 묶음의 이름·공통 시간·전체 비용을 변경합니다. 그룹별 장소·참여자·개인 방문 기록은 유지합니다.
- S15 방문 기록: 본인 기준 스탬프, 진행률, 기록 취소.
- Figma 마이페이지: 사진 선택·기본 사진 복원, 취향 재검사, 동반자, 진행 여행, 지난 여행, 로그아웃.
- 체험 모드에서는 여행 완료·기록 보관·새 여행 만들기·장소 위치 직접 선택도 조작할 수 있습니다.

체험 데이터는 `travel-maker.main.demo.v1`에 저장합니다. 로그인한 사용자의 기기 기록은 사용자 ID별 키로 분리합니다. 방문 기록과 체험 모드 사진은 기기에 저장합니다. 로그인 모드 사진은 기존 `PATCH /api/v1/users/me`에 저장하고, 성공 응답의 계정 사진을 마이페이지와 홈에 표시합니다. 기본 이미지 변경은 빈 사진 URL을 전송합니다(서버는 null로 정규화). 실패하면 기존 사진을 유지하고 재시도를 제공합니다. 과거 기기 사진 캐시는 계정 사진을 덮어쓰지 않습니다.

## 기존 백엔드 연결

PR #5의 프론트 공통 서비스·Firebase 인증·S01–S10 연결을 유지하고, 새 메인 UI에 연결했습니다. 백엔드와 AI 저장소는 수정하지 않았습니다.

PR #6(`966ee6e`)의 퀴즈 v1.0 영문 키 변환도 반영했습니다. 저장은 `Q_DESTINATION`·`MOUNTAIN` 등의 키를 사용하고, 기존 q1·한국어 응답도 재검사 선택으로 복원합니다. 서버 영문 취향 태그는 한국어로 표시합니다.

실서버는 `http://localhost:5174/`에서 Google 로그인으로 진입합니다. `127.0.0.1`은 현재 Firebase 인증 허용 도메인에 없으며, `?screen=trip`은 계속 로컬 체험 진입점입니다. 로그인 후 기존 확정 여행 또는 S10 확정에서 서버 여행 메인으로 진입합니다.

이 로컬 작업본에는 기존 배포 프론트의 공개 Firebase 웹 설정을 복원한 `.env.local`이 있습니다. 키 값은 커밋하지 않습니다. 새 작업 환경은 `.env.example`을 참고해 동일 프로젝트의 웹 앱 설정을 입력합니다.

Cloud Run API는 현재 localhost Origin을 허용하지 않아 개발 시 Vite 프록시를 사용합니다. `.env.development.local`에 `VITE_API_BASE_URL=/backend`, `DEV_API_TARGET=https://travel-maker-backend-iyz3t33kda-du.a.run.app`을 설정합니다. 프록시는 `/backend`만 제거하고 Firebase Bearer 인증은 그대로 전달합니다. 운영 빌드는 `.env.local` 또는 배포 환경의 직접 `VITE_API_BASE_URL`을 사용합니다. 환경 파일을 바꾸면 Vite를 다시 시작합니다.

설정 복원·실서버 검증 상태는 `../docs/superpowers/implementation/2026-12-02-live-integration-result.md`를 참고합니다.

- 조회: 기존 여행·멤버·일정 API.
- 검색: `/api/v1/places/search`에 등록된 장소.
- 추가: 기존 내부 장소 UUID와 서버 날짜 ID 사용.
- 수정: 기존 API가 받는 일정명·시작/종료 시간·예산.
- 삭제: 기존 항목 삭제 API. 분리 항목을 삭제하면 같은 부모에 속한 분리 일정 전체가 삭제됨을 안내합니다.
- 분리 그룹 개별 편집, 외부 장소 등록, 방문 스탬프 서버 저장, 여행 완료 상태 변경은 기존 서버가 제공하지 않아 서버 저장을 가장하지 않습니다.
- 번갈아 일정은 모두 함께 참여하며 `picked_by`는 취향의 주인을 설명하는 데만 사용합니다.
- 서버 저장 뒤 재조회만 실패하면 중복 저장을 막고 다시 불러오기 동작을 제공합니다.

홈·일정 헤더의 새로고침은 현재 ACTIVE 일정과 멤버를 다시 조회합니다. 체험 모드에서는 기기의 저장본을 읽습니다. 조회 실패 시 기존 내용을 유지하고, 편집 진입·로그아웃 후 이전 응답은 적용하지 않습니다. 새 버전이 확정되면 오래된 버전의 수정은 중단합니다. 분리 묶음은 편집 시작 값과 최신 값을 비교해 사용자가 바꾼 필드만 PATCH하며, 같은 필드의 충돌은 오류로 표시합니다.

시간대는 `Intl`이 지원하는 지역을 검색해 선택합니다. API에 추가 필드를 보내지 않고 `tripTimeZones`에 계정/여행별 기기 설정으로 저장합니다. 선택은 새로고침 후에도 유지되며 여행 날짜·입력한 현지 시각 자체는 변환하지 않습니다. 방문 기록도 항목 ID별 기기 인덱스로 보존해 이전 일정 버전으로 돌아오면 복원합니다. 새 항목 ID에 방문을 추정해 복사하지 않습니다.

## 검증

```sh
npm test
npm run lint
npm run build
```

Node 표준 테스트로 데이터 변환·분리/합류·시간 검증·저장 복원·서버 payload·퀴즈 호환성을 검증합니다. 초기 구현은 `../docs/superpowers/implementation/2026-12-02-main-rebuild-result.md`, 퀴즈·사진 후속 수정과 남은 작업은 `../docs/superpowers/implementation/2026-12-02-main-profile-sync-result.md`에 정리합니다.

P1 세 기능의 구현·검증은 `../docs/superpowers/implementation/2026-12-02-main-p1-result.md`를 참고합니다.


### 실사 사진

퀴즈36종과 일정 참고 이미지는 `public/assets/photos`의 로컬 WebP를 사용합니다. 원본·촬영자·라이선스는 해당 폴더의 `README.md`와 `credits.json`에 있습니다. 기존 기기 저장본의 quiz PNG 경로도 새 사진으로 표시하며 사용자 사진과 서버 별도 URL은 유지합니다. 검증 캡처는 `../docs/superpowers/implementation/2026-12-02-real-photos-result.md`를 참고합니다.


### 일정 생성 전제 조건과 복구

S03의9개 유효 응답, 전원 취향 등록, 초대 수락을 확인한 후 방장이 생성을 시작합니다. 전제 조건은 POST 직전 서버에서 다시 확인합니다. 방장 설문은 계정/여행별 이 기기에 저장하고 복원하며, 예산은 최신 서버 여행을 사용합니다. 자동 시작은 기존 작업을 우선 조회하고 실패 뒤 새 작업을 자동으로 만들지 않습니다. 명시적 재시도와 재생성도 방장이 수행합니다.

현재 API에서 다른 동행자의 실제 퀴즈 답변과 기기 간 설문 설정은 읽을 수 없습니다. 이 한계, picked_by 원인 재현, 모의/실서버 검증의 구분은 `../docs/superpowers/implementation/2026-12-02-generation-flow-result.md`를 참고합니다. 장소 카탈로그의 원본 MIT 고지는 `src/features/main/data/localPlacesData.LICENSE`에 보존합니다.
