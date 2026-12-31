// Offline only. Produces a curator research queue, NEVER an approval/publish path.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
import {classifySourceAdmission,classifySourceIntent} from '../../lib/sources/source-admission.mjs';
import {classifyDiscoverySignal} from '../../lib/sources/discovery-prefilter.mjs';
const args=process.argv.slice(2);assert.equal(args.length,3,'usage: data-directory review-seeds.json output.json');
const [dir,specFile,out]=args;const read=(n)=>JSON.parse(fs.readFileSync(path.join(dir,n),'utf8'));
const sample=[...read('source-part-0.json'),...read('source-part-1.json'),...read('source-part-2.json')];
const seen=new Map();const duplicateRows=[];for(const item of sample){
 if(!/^[0-9a-f]{64}$/.test(item.external_content_id)||!/^[0-9a-f]{64}$/.test(item.content_hash))throw Error('bad source identity');
 const prior=seen.get(item.external_content_id);if(prior){duplicateRows.push(item.external_content_id);prior.families.add(item.family);continue;}
 const classificationInput={source_platform:item.source_platform,raw_text:item.raw_text,content_scope:'search_snippet'};
 const admission=classifySourceAdmission(classificationInput),intent=classifySourceIntent(classificationInput),discovery=classifyDiscoverySignal(classificationInput);
 seen.set(item.external_content_id,{...item,families:new Set([item.family]),admission,intent,discovery});
}
const unique=Array.from(seen.values());const byPrefix=prefix=>{const rows=unique.filter(x=>x.external_content_id.startsWith(prefix));assert.equal(rows.length,1,'unique source prefix expected');return rows[0]};
const previous=read('source-part-5.json');const priorMap=new Map(previous.map(x=>[x.evidence_key,x]));
const seeds=JSON.parse(fs.readFileSync(specFile,'utf8'));const distinct=new Set();
const candidates=seeds.map((seed,i)=>{
 assert.ok(seed.title&&seed.category&&seed.evaluation&&seed.evidence?.length);
 assert.ok(!distinct.has(seed.title));distinct.add(seed.title);
 const evidence=seed.evidence.map(e=>{
  const row=byPrefix(e.prefix);const prior=priorMap.get(row.external_content_id.slice(0,16));
  return {key:row.external_content_id,contentHash:row.content_hash,authorFingerprint:row.author_key||null,sourcePlatform:row.source_platform,scope:row.content_scope,origin:row.source_origin_kind||'unclassified',publishedAt:row.published_at,observedParaphrase:e.note,role:e.role,priorFullContext:prior?{decision:prior.decision,linked:prior.linked}:null,precheck:{decision:row.professional_hint?'review':row.admission.decision,reasonCodes:row.professional_hint?['professional_source_hint_requires_review']:row.admission.reason_codes,requiresFullContext:true,intent:row.intent.intent,discovery:row.discovery.decision}};
 });
 const potential=evidence.filter(e=>e.role==='first_person_snippet'||e.role==='prior_context_candidate');
 const policyEligibleSnippets=potential.filter(e=>e.precheck.decision!=='reject');
 const uniqueContents=new Set(potential.map(x=>x.contentHash));const knownAuthorGroups=new Set(potential.map(x=>x.authorFingerprint).filter(Boolean));
 return {id:'review-'+String(i+1).padStart(2,'0'),title:seed.title,category:seed.category,evaluation:seed.evaluation,needed:seed.needed,evidence,potentialDistinctContentCount:uniqueContents.size,knownAuthorGroupCount:knownAuthorGroups.size,policyEligibleSnippetCount:new Set(policyEligibleSnippets.map(e=>e.contentHash)).size,status:policyEligibleSnippets.length?'needs_curator_review':'blocked_by_existing_admission',publishable:false,distinctIncidentsVerified:0,duplicateRisk:seed.duplicateRisk||null};
});
const summary={sampleRows:sample.length,uniqueSources:unique.length,duplicateQueryRows:duplicateRows.length,uniqueContentHashes:new Set(unique.map(x=>x.content_hash)).size,sourceTextScope:'search_snippet_only',precheck:{candidate:0,review:0,reject:0,professionalHint:0},hypotheses:candidates.length,potentialMultipleSnippets:candidates.filter(x=>x.potentialDistinctContentCount>=2).length,policyEligibleHypotheses:candidates.filter(x=>x.policyEligibleSnippetCount>0).length,blockedHypotheses:candidates.filter(x=>x.status==='blocked_by_existing_admission').length,publicationEligible:0};
for(const x of unique){summary.precheck[x.admission.decision]++;if(x.professional_hint)summary.precheck.professionalHint++;}
const result={summary,candidates};assert.ok(candidates.every(x=>x.publishable===false&&x.distinctIncidentsVerified===0));fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n',{mode:0o600});console.log(JSON.stringify(summary,null,2));
