// New external sources are capability-denied for durable ingestion until rights are established.
// Existing sources are not reauthorized by these entries; their prior pipeline remains intact.
const freeze = Object.freeze;
export const SOCIAL_DISCOVERY_POLICY = freeze({
  bluesky: freeze({access:'discovery_probe_only', credentials:'none', commercialStorage:false, republish:false, training:false,
    purpose:'ephemeral small public read, aggregate diagnostics only', robots:'https://public.api.bsky.app/robots.txt',
    policy:'https://bsky.network/docs/developer-guidelines/', rights:'https://bsky.social/about/support/tos'}),
  mastodon: freeze({access:'discovery_probe_only', credentials:'none', commercialStorage:false, republish:false, training:false,
    purpose:'ephemeral tagged public local statuses only, aggregate diagnostics only', robots:'https://mastodon.social/robots.txt',
    policy:'https://docs.joinmastodon.org/client/public/', rights:'https://help.joinmastodon.org/article/31-server-rules-and-dsa-informationmastodon-social-en'}),
  lemmy: freeze({access:'blocked_robots', credentials:'none', commercialStorage:false, republish:false, training:false,
    purpose:'no access: slrpnk.net explicitly blocks Dot/Codex and generic robots',robots:'https://slrpnk.net/robots.txt',
    rights:'https://wiki.f-hub.org/books/slrpnknet/page/lemmy-instance'}),
  dcinside: freeze({access:'blocked_written_permission_required', credentials:'not_available', commercialStorage:false, republish:false, training:false,
    purpose:'no access: provider requires prior written consent',rights:'https://sign.dcinside.com/join/agree'}),
});
export function assertDurableIngestionAllowed(sourcePlatform) {
  const key=String(sourcePlatform??'').trim().toLowerCase();
  // Mirrors existing DB constraint (migration 025); unknown aliases also fail before DB.
  if (!['threads','naver_blog'].includes(key)) {
    throw Object.assign(new Error('This external source is not approved for durable ingestion'),{code:'source_rights_not_approved',status:403});
  }
}
