import React, { PropsWithChildren, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ScreenFrame } from '../../common/ScreenFrame'
import { ScreenHeader } from '../../common/ScreenHeader'
import { journeyTestIds } from '../journeyTestIds'

interface JourneyDetailFrameProps {
  onBackPress: () => void
  headerAction?: ReactNode
}

/** The header and page around every state of the journey page. */
export const JourneyDetailFrame: React.FC<PropsWithChildren<JourneyDetailFrameProps>> = ({
  onBackPress,
  headerAction,
  children,
}) => {
  const { t } = useTranslation()

  return (
    // What scrolls or sits at the bottom adds the bottom safe area itself.
    <ScreenFrame testID={journeyTestIds.detail.screen} edges={['top', 'left', 'right']}>
      <ScreenHeader
        title={t('journey.detail.screenTitle')}
        onBackPress={onBackPress}
        rightContent={headerAction}
      />
      {children}
    </ScreenFrame>
  )
}
