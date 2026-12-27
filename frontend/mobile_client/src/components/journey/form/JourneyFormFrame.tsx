import React, { PropsWithChildren, ReactNode } from 'react'
import { StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { ScreenHeader } from '../../common'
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
  const styles = useThemedStyles(createStyles)

  return (
    <SafeAreaView
      testID={journeyTestIds.form.screen}
      edges={['top', 'left', 'right']}
      style={styles.screen}
    >
      <ScreenHeader
        testID={HEADER_TEST_ID}
        title={title}
        onClosePress={onClose}
        rightContent={submitButton}
      />
      {children}
    </SafeAreaView>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
  })
