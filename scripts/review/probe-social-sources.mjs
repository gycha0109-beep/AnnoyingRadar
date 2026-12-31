import {SOCIAL_PROBES,probeSource} from '../../lib/sources/social-discovery-probe.mjs';
import {SOCIAL_DISCOVERY_POLICY} from '../../lib/sources/social-discovery-policy.mjs';
// Deliberately no database, credential loading, pagination, retries, or raw response logs.
if(process.argv.slice(2).join(' ')!=='--one-shot'){
  console.log(JSON.stringify({mode:'dry_run',sources:SOCIAL_DISCOVERY_POLICY},null,2));process.exit(0);
}
const results=[];const stopped=new Set();
for(const spec of SOCIAL_PROBES){
  if(stopped.has(spec.platform))continue;
  const result=await probeSource(spec);results.push(result);
  if(result.status!=='connected_ephemeral_only')stopped.add(spec.platform);
  await new Promise(r=>setTimeout(r,1000));
}
console.log(JSON.stringify({mode:'one_shot',results,blocked:Object.entries(SOCIAL_DISCOVERY_POLICY).filter(([,p])=>p.access.startsWith('blocked')).map(([source,p])=>({source,status:p.access})),rawRetention:0,productionWrites:0},null,2));
