import React, { PropsWithChildren, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ScreenFrame } from '../../common/ScreenFrame'
import { ScreenHeader, ScreenHeaderProps } from '../../common/ScreenHeader'
import { journeyTestIds } from '../journeyTestIds'

interface JourneyDetailFrameProps {
  /** Left out while it isn't known whose journey it is. */
  title?: string
  titleLink?: ScreenHeaderProps['titleLink']
  onBackPress: () => void
  headerAction?: ReactNode
}

/** The header and page around every state of the journey page. */
export const JourneyDetailFrame: React.FC<PropsWithChildren<JourneyDetailFrameProps>> = ({
  title,
  titleLink,
  onBackPress,
  headerAction,
  children,
}) => {
  const { t } = useTranslation()

  return (
    // What scrolls or sits at the bottom adds the bottom safe area itself.
    <ScreenFrame testID={journeyTestIds.detail.screen} edges={['top', 'left', 'right']}>
      <ScreenHeader
        title={title ?? t('journey.detail.screenTitle')}
        titleLink={titleLink}
        onBackPress={onBackPress}
        rightContent={headerAction}
      />
      {children}
    </ScreenFrame>
  )
}
