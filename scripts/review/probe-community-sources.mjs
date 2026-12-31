import {COMMUNITY_CAPABILITIES} from '../../lib/sources/community-capabilities.mjs';
import {runCommunityProbes} from '../../lib/sources/community-probe.mjs';
console.log(JSON.stringify(process.argv.slice(2).join(' ')==='--one-shot'?await runCommunityProbes():{mode:'dry_run',sources:COMMUNITY_CAPABILITIES},null,2));
