import type { ListedContent } from '../../components/discover/discoverTypes'
import { FeedService } from '../../services/FeedService'
import { loadJourneysWithOwners } from './loadJourneysWithOwners'
import { loadPersonListItems } from './loadPersonListItems'

/** The results of all three tabs, so switching tabs never waits. */
export const loadSearchResults = async (
  searchText: string,
  currentUserId: string,
): Promise<ListedContent> => {
  const { journeys, users, steps } = await FeedService.getInstance().search(searchText)
  const [journeysWithOwners, people] = await Promise.all([
    loadJourneysWithOwners(journeys),
    loadPersonListItems(users, currentUserId),
  ])

  return { journeys: journeysWithOwners, people, steps }
}
