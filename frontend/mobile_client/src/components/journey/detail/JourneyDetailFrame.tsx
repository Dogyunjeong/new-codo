import React, { PropsWithChildren, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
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
  const styles = useThemedStyles(createStyles)

  return (
    // What scrolls or sits at the bottom adds the bottom safe area itself.
    <SafeAreaView
      testID={journeyTestIds.detail.screen}
      edges={['top', 'left', 'right']}
      style={styles.screen}
    >
      <ScreenHeader
        title={t('journey.detail.screenTitle')}
        onBackPress={onBackPress}
        rightContent={headerAction}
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
