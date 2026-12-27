import type { JourneyCategory } from '@base/shared-types'

/** FontAwesome6 icon names */
const JOURNEY_CATEGORY_ICONS: Record<JourneyCategory, string> = {
  career: 'briefcase',
  healing: 'seedling',
  parenting: 'children',
  mindfulness: 'spa',
  health: 'heart-pulse',
  learning: 'graduation-cap',
  creativity: 'palette',
  other: 'mountain',
}

export const getJourneyCategoryIcon = (category: JourneyCategory): string =>
  JOURNEY_CATEGORY_ICONS[category]
