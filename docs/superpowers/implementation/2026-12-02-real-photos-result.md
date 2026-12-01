# 실사 사진 교체 · 2026-12-02

퀴즈9단계36항목과 일정 사진에 실제 촬영 사진을 연결했다. 사용자 요청의 인스타 여행 기록 느낌을 기준으로 자연광, 거리와 음식, 사람이 공간을 사용하는 장면을 골랐다. 인스타그램 공개 태그는 계정 계속하기 화면으로 연결되어 게시물 사진을 복제하지 않았다. 앱 사진은 각 원본 페이지에서 무료 라이선스를 확인한 Unsplash 실사다.

## 변경

- 36개 WebP를 로컬 `/assets/photos/`에서 제공한다. 최대840px, 총 약4.91MB이며 실행 중 외부 사진 API나 키가 필요하지 않다.
- 모든 원본 URL·촬영자·라이선스를 [사진 출처](../../../gdg-frontend/public/assets/photos/README.md)와 [credits.json](../../../gdg-frontend/public/assets/photos/credits.json)에 기록했다. [개별 원본 검증](real-photos/license-checks.json)36/36이 일치한다.
- `quizPhoto`와 `resolvePhotoSource`로 사진을 연결한다. 기존 저장본의 `/assets/quiz-*.png`도 표시할 때 새 사진으로 변환하므로 개인 여행 데이터를 초기화하지 않는다.
- 서버에서 온 별도 사진 URL과 사용자 업로드 데이터 URL은 보존한다. 서버 사진이 없으면 장소 분류에 맞는 실사 참고 사진을 사용한다. 상세에는 ‘참고 사진’을 표시해 실제 장소의 확정 사진으로 오해하지 않게 했다.
- 퀴즈36개 API 옵션 키, Figma 화면 구조, 지도·방문·시간대 기능은 유지한다. 백엔드·AI 코드는 변경하지 않았다.

## 검증

- 오래된 사진 경로와 서버 사진 미등록 사례를 먼저 실패시킨 뒤 수정했다. 전체 Node55/55, lint 오류·경고0, build 성공.
- 실제 퀴즈9단계에서 고유한 사진36장이 모두 로드·디코딩되고 크기를 갖는 것을 확인했다. 최종 저장 버튼은 누르지 않았고 취향 프로필은 미등록 상태로 유지했다.
- 기존 저장 일정의 썸네일9개도 새 실사로 표시됐다. 320×640,393×852,430×740에서 가로 넘침이 없었다.
- 320px 장소 상세에서 사진과 참고 표시를 확인했다. 원래 로컬 체험 저장본은 검증 후 복구했다.

[사진36장 모아보기](real-photos/contact-sheet.png) · [첫 퀴즈](real-photos/quiz-1.png) · [먹거리 퀴즈](real-photos/quiz-4.png) · [일정 탭](real-photos/schedule.png) · [장소 상세](real-photos/place-detail.png) · [브라우저 근거](real-photos/browser-evidence.json)

실제 서버 저장 검증은 [Firebase 연동 결과](2026-12-02-live-integration-result.md)에 별도로 기록했다. 사진 저장·원복과 시험 여행 삭제는 확인했고, 일정 생성은 상류 응답 검증 오류로 실패했다.
