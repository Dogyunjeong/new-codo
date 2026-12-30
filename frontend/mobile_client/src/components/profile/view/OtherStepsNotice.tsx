import React from 'react'
import { useTranslation } from 'react-i18next'
import { EmptyState } from '../../common/EmptyState'
import { profileViewTestIds } from './profileViewTestIds'

interface OtherStepsNoticeProps {
  firstName: string
}

/** What the profile of someone without visible steps says. */
export const OtherStepsNotice: React.FC<OtherStepsNoticeProps> = ({ firstName }) => {
  const { t } = useTranslation()

  return (
    <EmptyState
      iconName="shoe-prints"
      title={t('profile.view.steps.emptyOther.title')}
      message={t('profile.view.steps.emptyOther.message', { firstName })}
      testID={profileViewTestIds.emptySteps}
    />
  )
}
