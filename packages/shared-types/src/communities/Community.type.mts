/** What people in Ziririt gather around. A journey can be in one, or in none. */
export const COMMUNITY_IDS = ['language-learning', 'game'] as const;

export type CommunityId = (typeof COMMUNITY_IDS)[number];
