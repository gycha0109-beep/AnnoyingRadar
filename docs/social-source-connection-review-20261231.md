# 생활 고충 소스 연동 검수 (2026-12-31)

목적: 일반 사용자 스스로 표현한 작고 구체적인 불편을 찾는다. 정부 민원 데이터 확대는 이번 대상이 아니다. 기존 3개 공개 문제와 3,893 검색 요약의 데이터는 변경하지 않았다.

| 출처 | 공식 접근 / 실제 검수 | 상용 콘텐츠 권한 | 조치 |
| --- | --- | --- | --- |
| Bluesky | 공개 API robots.txt AI 전체 차단 없음, 공개 API 접근 허용. 공식 searchPosts 영어 5개 요청 1회 결과 HTTP 403. | 원문 작성자가 권리 보유. 상업용 저장/가공/재공개 별도 권리 미검증. | 독립 연결 구현, 실사용 미활성화. 403 뒤 한국어 요청/재시도/우회 중단. |
| Mastodon | 공식 public hashtag API, mastodon.social robots 일반 허용·LLM 학습 금지. 1회 공개 로컬 repair 요청 HTTP 200, 5개 수신. | 작성자 권리 및 상용 저장/가공 권리 미검증. | 독립 소량 읽기 연결 검증만. 실제 글 저장 0. |
| Lemmy slrpnk.net | 자체 원본 게시글 CC BY-SA 4.0 이상 표시에도 robots.txt Dot/Codex/일반 전체 금지. | 내용 라이선스와 자동 접근 허락은 별개. | 실제 콘텐츠 요청 0, 연동 차단. |
| DCInside | 최신 이용약관 16조 사전 서면 동의 없는 모든 크롤링 금지. 공개 원문 API 또는 자동 수집 제휴 허용 경로 미확인. | 사전 동의 없는 상업적 정보 이용 금지. | 실제 콘텐츠 요청 0, 연동 차단. |

Mastodon 5개 소량 샘플: 4명의 서로 다른 계정(식별값 외부 출력 없음), 링크/광고 가능성 2, 기타 불확정 3, 명백한 일상 고충 0. 단순 규칙의 진단이며 시장 대표 표본 아님. 게시글/저자명/ID/연락처는 저장하지 않았고 사용자 글을 학습이나 외부 AI에 전송하지 않았다. Bluesky 실패 원인(서버 인증 요구, 네트워크/정책 제한 등)은 확정하지 않는다.

신규 출처는 명시적인 열람 목적만 허용하는 등록부, 최대 5개 일회 요청, 알 수 없는 응답 및 429/403 정지, 비공개·비노출·민감 글 배제, 원문/작성자 값 반환 불가, DB 기록 사전 차단을 제공한다. 기존 DB 신규 출처 제약 025를 그대로 유지한다. 미등록 소스도 기록 차단한다. 자동 수집 스케줄과 관리자 운영 UI는 활성화하지 않았다. 현재 신규 소스 영구 수집 승인 0, 비용 0, 운영 쓰기 0.

공식 출처:
- https://public.api.bsky.app/robots.txt ; https://bsky.network/docs/rate-limits/ ; https://bsky.network/docs/developer-guidelines/ ; https://bsky.network/docs/about-bluesky-content/visibility-preferences/ ; https://bsky.social/about/support/tos
- https://mastodon.social/robots.txt ; https://docs.joinmastodon.org/client/public/ ; https://docs.joinmastodon.org/methods/timelines/ ; https://docs.joinmastodon.org/api/rate-limits/ ; https://help.joinmastodon.org/article/31-server-rules-and-dsa-informationmastodon-social-en
- https://slrpnk.net/robots.txt ; https://wiki.f-hub.org/books/slrpnknet/page/lemmy-instance
- https://sign.dcinside.com/join/agree ; https://nstatic.dcinside.com/dc/w/policy/policy_index.html

재현: `node --test tests/social-discovery-probe.test.mjs` (합성 자료 4개); `node scripts/review/probe-social-sources.mjs` 는 요청 없는 정책 확인. `--one-shot`은 실제 공개 API를 읽으므로 새로운 허용 범위 및 공급자 정책 재확인 후에만 실행. 반복하지 않는다.
