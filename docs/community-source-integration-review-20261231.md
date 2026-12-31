# 커뮤니티 연결 검수 (운영 미반영)

기존 수집과 공개 콘텐츠는 조사/수정하지 않았다. 신규 연결은 메타데이터만 일회 검수하도록 만들었으며, 영구 저장·AI 입력·공개는 신규 capability에서 전부 거부한다. Naver Search API 2026-09-07 특약(https://developers.naver.com/notice/article/33400) 및 2026-10-07 최신 약관(https://developers.naver.com/products/intro/terms/terms.md)을 근거로 이 브랜치에서는 신규 Naver 수집 실행 및 저장을 차단했다. 기존 DB에는 접근하지 않았다. 기존 Naver 자료의 권리 확인 및 보존/정리 정책은 운영 변경 전에 별도 확인할 사항이다.

실제 어댑터 one-shot 검수 (개인정보/게시물 원문 저장 없음):

| 출처 | 공식 endpoint | robots | HTTP | 결과 |
| --- | --- | --- | --- | --- |
| GNOME | https://discourse.gnome.org/latest.rss | 200 / 해당 경로 허용 | 200 | 30/30 고유 RSS 항목, 원문 미보존 |
| XETOWN | https://xetown.com/sitemap.xml | 200 / 명시 sitemap | 200 | 32/32 하위 사이트맵, 링크 추적 없음 |
| Wikivoyage | https://dumps.wikimedia.org/other/mediawiki_content_current/enwikivoyage/ | 공식 공개 덤프 호스트 robots 404 | 200 | 5/5 월별 인덱스, 다운로드 없음 |

GNOME/Maker Forums 텍스트 CC BY-SA 4.0, XETOWN Q&A는 2022-06-01 이후 대상(https://xetown.com/notice/1684445), Wikivoyage 공식 export는 무료 재이용 가능(https://meta.wikimedia.org/wiki/Data_dumps). 사용자 데이터 원문, 라이선스/저자 표시, 개별 자료 권리, 삭제/정정, 상용 이용 범위를 보장하지 않는 기술 연결이다. 재이용 정식 설계 승인과 정책 검토 전 목록 상태만 유지한다.

이전 실증 Mastodon 5개/4 익명 작성자/직접 불편 후보 0; Bluesky 403에 중단; Lemmy robots 차단; DCInside 서면 허가. Maker robots 응답이 HTML, OSCEdays 503, StackExchange 이용정책 확인 필요, Reddit 신청 대기, iFixit 유료 상용 제외. 기존 Threads 연결은 확대하지 않았다. 정책/출처 링크 및 상태는 curator sources 화면에 표시된다.

실행: `node scripts/review/probe-community-sources.mjs` (dry run); `NODE_USE_ENV_PROXY=1 node scripts/review/probe-community-sources.mjs --one-shot` (명시적 1회만). 페이지 URL 및 역할 임의 지정 불가능, 별도 비용·DB·키·재시도·pagination 없음. RSS는 30개, 사이트맵 100개, 인덱스 30개 상한이며 본문 512KiB 상한; 외부 XML 엔티티 금지. 한 소스 실패가 나머지를 중단하지 않으며 반환값은 aggregate 및 공식 정책/endpoint뿐이다.

회귀: `node --test tests/community-probe.test.mjs tests/social-discovery-probe.test.mjs`.
