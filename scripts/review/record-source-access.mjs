// Stage 2: imports confirmed source-access outcomes, not source contents.
// Never treats accessibility failure as evidence or changes original admission decisions.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const [queuePath,evidencePath,queueOut]=process.argv.slice(2);
const queue=JSON.parse(fs.readFileSync(queuePath,'utf8'));
const urls=JSON.parse(fs.readFileSync(evidencePath,'utf8'));
const byKey=new Map(urls.map(x=>[x.external_content_id,x.canonical_url]));
assert.equal(byKey.size,17);
let attempts=0;
const reviewed=queue.candidates.filter(c=>c.status==='needs_curator_review');
assert.equal(reviewed.length,13);
for(const c of reviewed){
  c.status='blocked_source_policy';
  c.stage2={result:'full_context_unavailable',reason:'기존 출처의 AI 열람 제한 및 실제 접근 실패. 원문을 읽지 못했으며 독립 사건 확인 불가.'};
  for(const e of c.evidence){
    const u=new URL(byKey.get(e.key)); assert.ok(['blog.naver.com','creamystar.tistory.com'].includes(u.hostname));
    e.sourceAccess={host:u.hostname,result:'inaccessible',robots:'blocks_AI_access',originalContentVerified:false}; attempts++;
  }
}
assert.equal(attempts,17);
assert.ok(queue.candidates.every(c=>c.publishable===false && c.distinctIncidentsVerified===0));
queue.summary.stage2={reviewedHypotheses:13,attemptedExistingSources:17,naver:16,tistory:1,fullContextRead:0,independentIncidentsVerified:0,publicationEligible:0};
fs.writeFileSync(queueOut,JSON.stringify(queue,null,2),{mode:0o600});
