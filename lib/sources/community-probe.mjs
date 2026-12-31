import {COMMUNITY_CAPABILITIES,COMMUNITY_PROBE_KEYS,assertCommunityOperationAllowed} from './community-capabilities.mjs';
const MAX_BYTES=524288, AGENT='Dot/AnnoyingRadar-review-0.1';
const headers={Accept:'application/xml, application/rss+xml, text/xml, text/plain, text/html','User-Agent':AGENT};
const bounded=async(response,max=MAX_BYTES)=>{
 const length=Number(response.headers.get('content-length')||0);if(length>max)throw Error('oversized');
 const reader=response.body?.getReader();if(!reader)throw Error('missing body');let size=0;let parts=[];
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>max){await reader.cancel();throw Error('oversized');}parts.push(value);}}
 finally{reader.releaseLock();}
 return new TextDecoder().decode(Buffer.concat(parts));
};
// Fail closed on non-standard robots. Only simple matching of the reviewed public endpoints is needed.
export function robotsPermits(text,path){
 if(/<html|<!doctype/i.test(text)||!/^\s*user-agent\s*:/im.test(text))return false;
 const groups=[];let group=null;
 for(const raw of text.split(/\r?\n/)){
  const line=raw.split('#')[0].trim();const m=line.match(/^([^:]+):\s*(.*)$/);if(!m)continue;
  const field=m[1].toLowerCase().trim(),value=m[2].trim();
  if(field==='user-agent'){if(!group||group.rules.length){group={agents:[],rules:[]};groups.push(group);}group.agents.push(value.toLowerCase());}
  if(group&&['allow','disallow'].includes(field)&&value)group.rules.push({field,value});
 }
 const identity=AGENT.toLowerCase();const exact=groups.filter(g=>g.agents.some(a=>a!=='*'&&identity.startsWith(a))||g.agents.some(a=>a==='dot'||a==='codex'||a==='chatgpt'));
 const chosen=exact.length?exact:groups.filter(g=>g.agents.includes('*'));
 const matches=[];for(const g of chosen)for(const {field,value} of g.rules){const end=value.endsWith('$');const pattern=value.replace(/\$$/,'').split('*').map(p=>p.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('.*');if(new RegExp('^'+pattern+(end?'$':'')).test(path))matches.push({field,length:value.length});}
 matches.sort((a,b)=>b.length-a.length||(a.field==='allow'?-1:1));return matches[0]?.field!=='disallow';
}
function uniqueCount(values,limit){if(values.length>limit)throw Error('item limit');return{received:values.length,unique:new Set(values).size,duplicates:values.length-new Set(values).size};}
export function parseCommunityMetadata(text,mode,limit){
 if(mode==='dump_index'){
  if(!/Index of \/other\/mediawiki_content_current\/enwikivoyage\//i.test(text))throw Error('index format');
  return uniqueCount([...text.matchAll(/href="(\d{4}-\d{2}-\d{2})\/"/g)].map(m=>m[1]),limit);
 }
 if(/<!DOCTYPE|<!ENTITY/i.test(text))throw Error('unsafe xml');
 if(mode==='rss'){
  if(!/<rss\b/i.test(text)||!/<\/rss>/i.test(text))throw Error('rss format');
  const ids=[...text.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)].map(m=>m[1].match(/<guid\b[^>]*>([^<]+)<\/guid>/i)?.[1]??m[1].match(/<link\b[^>]*>([^<]+)<\/link>/i)?.[1]??null);
  if(ids.some(v=>!v))throw Error('missing item identity');return uniqueCount(ids,limit);
 }
 if(mode==='sitemap'){
  if(!/<sitemapindex\b/i.test(text)||!/<\/sitemapindex>/i.test(text))throw Error('sitemap format');
  const locations=[...text.matchAll(/<sitemap\b[^>]*>\s*<loc>([^<]+)<\/loc>[\s\S]*?<\/sitemap>/gi)].map(m=>m[1]);
  if(locations.some(v=>!v.startsWith('https://xetown.com/')))throw Error('unexpected sitemap host');return uniqueCount(locations,limit);
 }
 throw Error('unrecognized mode');
}
export async function probeCommunitySource(key,{fetchImpl=globalThis.fetch}={}){
 const p=assertCommunityOperationAllowed(key,'probe');const r={key,endpoint:p.endpoint,rights:p.rights,mode:p.mode,status:'pending',robotsStatus:null,httpStatus:null,received:0,unique:0,duplicates:0,retainedRecords:0,persistedRecords:0,publishedRecords:0};
 const request=url=>fetchImpl(url,{headers,redirect:'error',signal:AbortSignal.timeout(20000)});
 try{
  const robots=await request(p.robots);r.robotsStatus=robots.status;
  // Official Wikimedia public export host explicitly provides downloads. Its robots file is absent (404), not a block.
  if(!(key==='wikivoyage'&&robots.status===404)&&(!robots.ok||!robotsPermits(await bounded(robots,65536),new URL(p.endpoint).pathname))) {r.status='robots_unverified_stop';return r;}
  const response=await request(p.endpoint);r.httpStatus=response.status;
  if(!response.ok){r.status=response.status===429?'rate_limited_stop':'not_accessible_stop';return r;}
  const mime=response.headers.get('content-type')||'';
  if(p.mode==='dump_index'?!/text\/html/i.test(mime):!/xml/i.test(mime)){r.status='unexpected_content_stop';return r;}
  Object.assign(r,parseCommunityMetadata(await bounded(response),p.mode,p.limit));
  r.status='connected_metadata_only';return r;
 }catch{r.status='network_or_response_stop';return r;}
}
export async function runCommunityProbes({fetchImpl=globalThis.fetch}={}){
 const results=[];for(const key of COMMUNITY_PROBE_KEYS)results.push(await probeCommunitySource(key,{fetchImpl}));
 return{results,blocked:Object.values(COMMUNITY_CAPABILITIES).filter(p=>!COMMUNITY_PROBE_KEYS.includes(p.key)).map(p=>({key:p.key,status:p.status,reason:p.reason})),rawRetention:0,productionWrites:0};
}
