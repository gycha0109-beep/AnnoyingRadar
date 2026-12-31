import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SOCIAL_DISCOVERY_POLICY,assertDurableIngestionAllowed} from '../lib/sources/social-discovery-policy.mjs';
import {SOCIAL_PROBES,probeSource} from '../lib/sources/social-discovery-probe.mjs';
import {createSourceIngestionRun,persistSourceSignals} from '../lib/sources/service.mjs';

test('policy forbids new external source persistence before any database access',async()=>{
  const db={from(){throw new Error('DB must not be contacted');}};
  for(const source of [...Object.keys(SOCIAL_DISCOVERY_POLICY),'unregistered','bluesky_public']){
    assert.throws(()=>assertDurableIngestionAllowed(source),{code:'source_rights_not_approved'});
    await assert.rejects(createSourceIngestionRun(db,{sourcePlatform:source}),{code:'source_rights_not_approved'});
    await assert.rejects(persistSourceSignals(db,{signals:[{source_platform:source}]}),{code:'source_rights_not_approved'});
  }
  assert.throws(()=>assertDurableIngestionAllowed('naver_blog'),{code:'source_rights_not_approved'});
  assert.doesNotThrow(()=>assertDurableIngestionAllowed('threads'));
});
test('only approved small probes, no raw user content in outputs; duplicate and visibility protected',async()=>{
  const row={uri:'at://synthetic/post/1',author:{did:'did:example:synthetic'},record:{text:"I can't get my refund and it's frustrating"}};
  const response={status:200,ok:true,json:async()=>({posts:[row,row,{...row,uri:'at://synthetic/post/2',author:{did:'did:example:hide',labels:[{val:'!no-unauthenticated'}]}},{...row,uri:'at://synthetic/post/3',record:{text:'my email is test@example.invalid'}}]})};
  let calls=0;
  const result=await probeSource(SOCIAL_PROBES[0],{fetchImpl:async(url,opts)=>{calls++;assert.equal(url.host,'public.api.bsky.app');assert.equal(url.searchParams.get('limit'),'5');assert.equal(opts.redirect,'error');assert.ok(!opts.headers.Authorization);return response;}});
  assert.equal(calls,1);assert.equal(result.received,4);assert.equal(result.eligible,1);assert.equal(result.possiblyFirstHandFriction,1);
  assert.equal(result.persistedRecords,0); assert.ok(!JSON.stringify(result).includes('synthetic'));assert.ok(!JSON.stringify(result).includes('example.invalid'));
  await assert.rejects(probeSource({platform:'lemmy',query:'test',lang:null},{fetchImpl:()=>{throw Error('must not call')}}),/not allowlisted/);
});
test('429 stops; unrelated or malformed responses cannot enter storage',async()=>{
  const spec=SOCIAL_PROBES[0]; let calls=0;
  const limited=await probeSource(spec,{fetchImpl:async()=>{calls++;return{status:429,ok:false};}});
  assert.equal(calls,1);assert.equal(limited.status,'rate_limited_stop');
  const invalid=await probeSource(spec,{fetchImpl:async()=>({status:200,ok:true,json:async()=>({posts:Array(6).fill({})})})});
  assert.equal(invalid.status,'unexpected_payload_stop');assert.equal(invalid.persistedRecords,0);
});
test('Mastodon restricts to local public posts and no private, sensitive, reply, unlisted or non-discoverable material',async()=>{
 const valid={id:'synthetic-1',content:'<p>My device is broken.</p>',visibility:'public',account:{id:'synthetic-account',indexable:true,discoverable:true}};
 const res=await probeSource(SOCIAL_PROBES[2],{fetchImpl:async(url)=>{assert.equal(url.host,'mastodon.social');assert.equal(url.searchParams.get('local'),'true');return{status:200,ok:true,json:async()=>[valid,{...valid,id:'synthetic-2',visibility:'private'},{...valid,id:'synthetic-3',account:{id:'private',indexable:false}},{...valid,id:'synthetic-4',sensitive:true}]}}});
 assert.equal(res.received,4);assert.equal(res.eligible,1);assert.equal(res.possiblyFirstHandFriction,1);
 assert.equal(res.retainedRecords,0);assert.ok(!JSON.stringify(res).includes('synthetic'));
});
