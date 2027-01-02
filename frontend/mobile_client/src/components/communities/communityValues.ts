import { COMMUNITY_IDS, CommunityId, PARTNER_APPS, PostSource } from '@base/shared-types'

/** The id in a link can be anything. */
export const findCommunityId = (communityIdParam?: string): CommunityId | undefined =>
  COMMUNITY_IDS.find((communityId) => communityId === communityIdParam)

export const getCommunityApps = (communityId: CommunityId): PostSource[] =>
  (Object.keys(PARTNER_APPS) as PostSource[]).filter(
    (source) => PARTNER_APPS[source].communityId === communityId,
  )
