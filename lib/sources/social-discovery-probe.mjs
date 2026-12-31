import {SOCIAL_DISCOVERY_POLICY} from './social-discovery-policy.mjs';
const queries=Object.freeze([
  {platform:'bluesky',query:'"refund" "frustrating"',lang:'en'},
  {platform:'bluesky',query:'"불편" "앱"',lang:'ko'},
  {platform:'mastodon',query:'repair',lang:null},
]);
export const SOCIAL_PROBES=queries;
const LIMIT=5;
function endpoint({platform,query,lang}){
  if(platform==='bluesky'){
    const u=new URL('https://public.api.bsky.app/xrpc/app.bsky.feed.searchPosts');
    u.searchParams.set('q',query);u.searchParams.set('sort','latest');u.searchParams.set('lang',lang);u.searchParams.set('limit',String(LIMIT));return u;
  }
  if(platform==='mastodon'){
    const u=new URL('https://mastodon.social/api/v1/timelines/tag/'+encodeURIComponent(query));
    u.searchParams.set('local','true');u.searchParams.set('limit',String(LIMIT));return u;
  }
  throw new Error('Source not approved for probing');
}
function normalize(platform,row){
  if(platform==='bluesky'){
    if(!row?.record||typeof row.record.text!=='string'||!row.uri||!row.author?.did)return null;
    // Respect account visibility preference and skip labeled sensitive/moderated material.
    if((row.author.labels??[]).some(l=>!l.neg)|| (row.labels??[]).some(l=>!l.neg))return null;
    if(row.record.reply || row.record.embed?.$type==='app.bsky.embed.record')return null;
    return {text:row.record.text, id:row.uri, author:row.author.did};
  }
  if(row?.visibility!=='public'||row.sensitive||row.reblog||row.in_reply_to_id||row.account?.bot||
    row.account?.discoverable===false||row.account?.indexable===false||row.spoiler_text||!row.id||!row.account?.id)return null;
  if(typeof row.content!=='string')return null;
  return {text:row.content.replace(/<[^>]*>/g,' ').replace(/&[^;]+;/g,' '),id:row.id,author:row.account.id};
}
function assess(text){
  if(/https?:\/\/|\b(?:affiliate|sponsored|coupon|promo code|discount code)\b|광고|협찬|할인코드/i.test(text))return 'promotional_or_linked';
  if(/\b(?:I |my |me |we |our )/i.test(text)||/제가|저는|내가|나도|했는데|했더니/.test(text)){
    if(/refund|frustrat|annoy|hard to|difficult|can.t|won.t|broken|problem|issue|pain|불편|짜증|환불|안돼|안 돼|오류|어려|고장/i.test(text)) return 'possibly_first_hand_friction';
  }
  return 'other_or_uncertain';
}
export async function probeSource(spec,{fetchImpl=globalThis.fetch}={}){
  if(!queries.some(q=>q.platform===spec?.platform&&q.query===spec?.query&&q.lang===spec?.lang)||
     SOCIAL_DISCOVERY_POLICY[spec.platform]?.access!=='discovery_probe_only')throw new Error('Probe not allowlisted');
  const result={platform:spec.platform,language:spec.lang??'mixed',query:spec.query,access:'discovery_probe_only',
    requestedLimit:LIMIT,httpStatus:null,received:0,eligible:0,distinctAnonymousAuthors:0,possiblyFirstHandFriction:0,promotionalOrLinked:0,otherOrUncertain:0,
    retainedRecords:0,persistedRecords:0,publishedRecords:0};
  try{
    const response=await fetchImpl(endpoint(spec),{headers:{Accept:'application/json','User-Agent':'Dot/AnnoyingRadar-connection-review-0.1'},redirect:'error',signal:AbortSignal.timeout(20000)});
    result.httpStatus=response.status;
    if(response.status===429){result.status='rate_limited_stop';return result;}
    if(!response.ok){result.status='not_accessible';return result;}
    const body=await response.json();
    const rows=spec.platform==='bluesky'?body.posts:body;
    if(!Array.isArray(rows)||rows.length>LIMIT){result.status='unexpected_payload_stop';return result;}
    result.received=rows.length;
    const ids=new Set(),authors=new Set();
    for(const row of rows){
      const item=normalize(spec.platform,row);if(!item||ids.has(item.id))continue;
      const text=item.text;
      // Do not classify sensitive PII or suspected sensitive topics. No text or IDs escape this call.
      if(/\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b|(?:\+?\d[\s-]?){10,}|suicid|medical diagnosis|bank account|주민등록|자살|계좌번호/i.test(text))continue;
      ids.add(item.id);authors.add(item.author); result.eligible++;
      const type=assess(text);
      if(type==='possibly_first_hand_friction')result.possiblyFirstHandFriction++;
      else if(type==='promotional_or_linked')result.promotionalOrLinked++;
      else result.otherOrUncertain++;
    }
    result.distinctAnonymousAuthors=authors.size;
    result.status='connected_ephemeral_only';
    return result;
  }catch(error){result.status=error?.name==='TimeoutError'?'timeout_stop':'network_or_response_error';return result;}
}
