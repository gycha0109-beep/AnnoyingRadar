// A checked capability is not approval to store, classify with AI, or redistribute posts.
const deny={storage:false,commercialPublication:false,aiInput:false};
const entries={
 gnome:{name:'GNOME Discourse',language:'EN',domain:'디지털 사용 불편',status:'read_only',mode:'rss',endpoint:'https://discourse.gnome.org/latest.rss',robots:'https://discourse.gnome.org/robots.txt',rights:'https://discourse.gnome.org/tos',reason:'CC BY-SA 4.0; 최신 RSS 한 번만, 본문/작성자 저장 금지',limit:30,prior:'HTTP 200 / 30개'},
 xetown:{name:'XETOWN',language:'KO',domain:'웹 개발·운영',status:'metadata_only',mode:'sitemap',endpoint:'https://xetown.com/sitemap.xml',robots:'https://xetown.com/robots.txt',rights:'https://xetown.com/rule',reason:'2022-06-01 이후 Q&A CC BY-SA, 검색 차단; 공식 사이트맵 개수만 확인',limit:100,prior:'HTTP 200 / 32개 하위 사이트맵'},
 wikivoyage:{name:'Wikivoyage',language:'EN',domain:'여행·교통',status:'metadata_only',mode:'dump_index',endpoint:'https://dumps.wikimedia.org/other/mediawiki_content_current/enwikivoyage/',robots:'https://dumps.wikimedia.org/robots.txt',rights:'https://meta.wikimedia.org/wiki/Data_dumps',reason:'공식 월별 데이터 제공 목록만; 사이트 API 차단, 덤프 다운로드 금지',limit:30,prior:'HTTP 200 / 5개 월별 공개 목록'},
 maker:{name:'Maker Forums',language:'EN',domain:'DIY·수리',status:'blocked_access_unverified',rights:'https://forum.makerforums.info/tos',reason:'CC BY-SA 4.0; robots 응답 HTML이라 RSS 접근 정책 미확인'},
 oscedays:{name:'OSCEdays',language:'EN',domain:'수리·재활용',status:'blocked_access_unverified',rights:'https://community.oscedays.org/t/can-i-reuse-information-shared-on-the-oscedays-website-and-in-this-forum/4620',reason:'공개 라이선스 확인, 실제 서버 503'},
 stackexchange:{name:'Stack Exchange',language:'EN',domain:'분야별 Q&A',status:'blocked_use_policy',rights:'https://stackoverflow.com/legal/acceptable-use-policy',reason:'공개 라이선스와 API 존재, 경쟁 제품/AI 등 사용 제한 검토 필요'},
 bluesky:{name:'Bluesky',language:'KO/EN',domain:'일상',status:'blocked_response',rights:'https://bsky.social/about/support/tos',reason:'공식 공개 검색 403; 재시도/대체 서버 금지'},
 mastodon:{name:'Mastodon',language:'EN',domain:'일상·수리',status:'read_only_prior',rights:'https://help.joinmastodon.org/article/31-server-rules-and-dsa-informationmastodon-social-en',reason:'공식 공개 태그 연결 실증, 상용 축적 권리 없음',prior:'HTTP 200 / 5개, 직접 불편 후보 0'},
 lemmy:{name:'Lemmy (slrpnk.net)',language:'EN',domain:'커뮤니티',status:'blocked_robots',rights:'https://wiki.f-hub.org/books/slrpnknet/page/lemmy-instance',reason:'robots 자동 접근 금지'},
 dcinside:{name:'DCInside',language:'KO',domain:'일상',status:'blocked_written_permission',rights:'https://sign.dcinside.com/join/agree',reason:'운영자 사전 서면 허락 필요'},
 naver_blog:{name:'Naver (Blog/Cafe/Kin)',language:'KO',domain:'일상',status:'legacy_internal_only',rights:'https://developers.naver.com/notice/article/33400',reason:'기존 자료 보존, 신규 저장·수익화·AI 입력 금지 검토 상태'},
 reddit:{name:'Reddit',language:'EN',domain:'일상',status:'pending_provider_permission',rights:'https://redditinc.com/policies/data-api-terms',reason:'상업 API 허가 신청 응답 대기'},
 threads:{name:'Threads',language:'KO/EN',domain:'일상',status:'legacy_not_expanded',rights:'https://developers.facebook.com/docs/threads/',reason:'기존 어댑터와 기록 보존; 새 상용 사용 승인 아님'},
 ifixit:{name:'iFixit',language:'EN',domain:'DIY·수리',status:'blocked_paid_commercial',rights:'https://www.ifixit.com/Developers/Pricing',reason:'무료 비상업 한정; 유료 상용 제외'},
};
export const COMMUNITY_CAPABILITIES=Object.freeze(Object.fromEntries(Object.entries(entries).map(([key,value])=>[key,Object.freeze({key,...deny,credentials:'none',...value})])));
export const COMMUNITY_PROBE_KEYS=Object.freeze(['gnome','xetown','wikivoyage']);
export function assertCommunityOperationAllowed(key,operation){
 const p=COMMUNITY_CAPABILITIES[key];
 if(operation==='probe'&&p&&COMMUNITY_PROBE_KEYS.includes(key))return p;
 throw Object.assign(new Error('Source operation not approved'),{code:'source_rights_not_approved',status:403});
}
