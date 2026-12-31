import {COMMUNITY_CAPABILITIES} from '../../lib/sources/community-capabilities.mjs';
const labels={read_only:'읽기 검증',metadata_only:'목록만 확인',read_only_prior:'읽기 검증',blocked_access_unverified:'접근 미확인',blocked_use_policy:'이용정책 확인 필요',blocked_response:'접근 거절',blocked_robots:'자동 접근 금지',blocked_written_permission:'서면 허가 필요',legacy_internal_only:'기존 내부 자료만',pending_provider_permission:'허가 대기',legacy_not_expanded:'기존 연결 유지',blocked_paid_commercial:'유료 상용 제외'};
export default function CommunitySourceCapabilities(){
 return <section className="source-lab-panel" aria-labelledby="community-capabilities-title">
  <div className="source-lab-heading"><div><p className="curator-kicker">Community sources · isolated review</p><h2 id="community-capabilities-title">커뮤니티 연결 상태</h2></div><span>자동 공개 0개</span></div>
  <p className="source-lab-copy">연결 성공과 게시물 저장·사용 허가는 다릅니다. 신규 소스는 현재 검수 전용이며 운영 자료와 섞지 않습니다.</p>
  <div className="source-run-list">{Object.values(COMMUNITY_CAPABILITIES).map(p=><article key={p.key} className="source-lab-panel"><h3>{p.name} · {p.language}</h3><p>{p.domain} · {labels[p.status]}</p><p>{p.reason}</p>{p.prior?<p>최근 검증: {p.prior}</p>:null}<p><a href={p.rights} target="_blank" rel="noreferrer">공식 정책</a> · 게시물 저장 및 공개 미승인</p></article>)}</div>
 </section>;
}
