import type { AuthorDetails, JourneyCategory, JourneySummary, UserSummary } from '@base/shared-types'

export interface JourneyWithOwner {
  journey: JourneySummary
  owner: AuthorDetails
}

/** A person as Discover and Search list them. */
export interface PersonListItem {
  user: UserSummary
  /** The category of their newest public journey, or null when they have none */
  newestJourneyCategory: JourneyCategory | null
  isMe: boolean
  isFollowedByMe: boolean
  /** When reading `isFollowedByMe` began. A follow changed after it counts more. */
  followReadAt: number
}

export type CategoryFilter = JourneyCategory | 'all'

export type SearchTab = 'journeys' | 'people' | 'steps'
