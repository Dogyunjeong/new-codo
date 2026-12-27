import type { TFunction } from 'i18next'
import React from 'react'
import { useTranslation } from 'react-i18next'
import type { DiscoverState } from '../../hooks/discover/useDiscoverContent'
import type { CategoryFilter } from './discoverTypes'
import { getCategoryFilterLabel } from './getCategoryFilterLabel'
import { getDiscoverEmptyTitle } from './getDiscoverEmptyTitle'
import { isDiscoverContentEmpty } from './isDiscoverContentEmpty'
import { PoliteAnnouncement } from './PoliteAnnouncement'

interface DiscoverAnnouncementProps {
  category: CategoryFilter
  state: DiscoverState
}

const getAnnouncement = ({ category, state }: DiscoverAnnouncementProps, t: TFunction) => {
  if (state.status !== 'loaded') {
    return ''
  }

  if (isDiscoverContentEmpty(state.content)) {
    return getDiscoverEmptyTitle(category, t)
  }

  return t('discover.loadedCategory', { category: getCategoryFilterLabel(category, t) })
}

/** Tells screen readers that the chosen category has loaded. */
export const DiscoverAnnouncement: React.FC<DiscoverAnnouncementProps> = (props) => {
  const { t } = useTranslation()

  return <PoliteAnnouncement message={getAnnouncement(props, t)} />
}
