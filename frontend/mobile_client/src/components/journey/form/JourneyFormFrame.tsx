import React, { PropsWithChildren, ReactNode } from 'react'
import { ScreenHeader } from '../../common/ScreenHeader'
import { ScreenFrame } from '../../common/ScreenFrame'
import { journeyTestIds } from '../journeyTestIds'

interface JourneyFormFrameProps {
  title: string
  onClose: () => void
  submitButton?: ReactNode
}

/** ScreenHeader adds `-close-button`, which makes `journeyTestIds.form.closeButton`. */
const HEADER_TEST_ID = 'journey-form'

/** The screen around the form, also while the journey loads or can't be shown. */
export const JourneyFormFrame: React.FC<PropsWithChildren<JourneyFormFrameProps>> = ({
  title,
  onClose,
  submitButton,
  children,
}) => {
  return (
    <ScreenFrame testID={journeyTestIds.form.screen} edges={['top', 'left', 'right']}>
      <ScreenHeader
        testID={HEADER_TEST_ID}
        title={title}
        onClosePress={onClose}
        rightContent={submitButton}
      />
      {children}
    </ScreenFrame>
  )
}
