import type { ListedContent } from '../../components/discover/discoverTypes'

/** Leaves out the journeys and steps of blocked people, and the people themselves. */
export const withoutBlockedPeople = (
  { journeys, people, steps }: ListedContent,
  blockedUserIds: ReadonlySet<string>,
): ListedContent => ({
  journeys: journeys.filter(({ owner }) => !blockedUserIds.has(owner.userId)),
  people: people.filter(({ user }) => !blockedUserIds.has(user.userId)),
  steps: steps.filter(({ author }) => !blockedUserIds.has(author.userId)),
})
