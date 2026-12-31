import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {spawnSync} from 'node:child_process';
test('offline curator queue dedupes source identity, retains policy rejection, emits no raw source content or publication authority',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ar-review-'));
 try{
  const id='a'.repeat(64),hash='b'.repeat(64);const src={family:'synthetic',external_content_id:id,content_hash:hash,source_platform:'naver_blog',source_origin_kind:null,content_scope:'search_snippet',raw_text:'온라인 쇼핑 환불 방법 총정리\n\n일반적인 절차를 설명합니다. NEVER_COPY_SOURCE_RAW',author_key:null,professional_hint:true};
  const dump=(name,value)=>fs.writeFileSync(path.join(dir,name),JSON.stringify(value));
  dump('source-part-0.json',[src]);dump('source-part-1.json',[{...src,family:'duplicate'}]);dump('source-part-2.json',[]);dump('source-part-5.json',[]);
  dump('seeds.json',[{title:'<script>unsafe</script>',category:'쇼핑',evaluation:'가설',needed:'별개 원문 확인',evidence:[{prefix:'aaaaaaaaaaaa',note:'검토용 요약',role:'first_person_snippet'}]}]);
  let run=spawnSync(process.execPath,['scripts/review/prepare-content-candidates.mjs',dir,path.join(dir,'seeds.json'),path.join(dir,'queue.json')],{encoding:'utf8'});assert.equal(run.status,0,run.stderr);
  const raw=fs.readFileSync(path.join(dir,'queue.json'),'utf8'),q=JSON.parse(raw);assert.equal(q.summary.uniqueSources,1);assert.equal(q.summary.duplicateQueryRows,1);assert.equal(q.summary.publicationEligible,0);assert.equal(q.candidates[0].publishable,false);assert.equal(q.candidates[0].distinctIncidentsVerified,0);assert.ok(!raw.includes('NEVER_COPY_SOURCE_RAW'));assert.equal(q.candidates[0].evidence[0].precheck.decision,'review');
  run=spawnSync(process.execPath,['scripts/review/render-curator-queue.mjs',path.join(dir,'queue.json'),path.join(dir,'queue.html')],{encoding:'utf8'});assert.equal(run.status,0,run.stderr);const h=fs.readFileSync(path.join(dir,'queue.html'),'utf8');assert.ok(h.includes('&lt;script&gt;unsafe&lt;/script&gt;'));assert.ok(!h.includes('<script>unsafe'));assert.ok(h.includes('공개 승인'));
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
});
