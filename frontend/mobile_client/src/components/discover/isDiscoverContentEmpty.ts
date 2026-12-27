import type { DiscoverContent } from '../../hooks/discover/loadDiscoverContent'

export const isDiscoverContentEmpty = ({ journeys, people, steps }: DiscoverContent): boolean =>
  journeys.length === 0 && people.length === 0 && steps.length === 0
