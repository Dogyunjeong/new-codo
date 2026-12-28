import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { IconButton } from '../../common/IconButton'
import { journeyTestIds } from '../journeyTestIds'

interface JourneyMenuButtonProps {
  onPress: () => void
}

/** Opens the journey's menu. As far from the right edge as the back button is from the left. */
export const JourneyMenuButton: React.FC<JourneyMenuButtonProps> = ({ onPress }) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  return (
    <IconButton
      iconName="ellipsis-vertical"
      accessibilityLabel={t('journey.detail.menu.openLabel')}
      onPress={onPress}
      style={styles.button}
      testID={journeyTestIds.detail.menuButton}
    />
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    // Takes back the space that ScreenHeader keeps for buttons with a text.
    button: {
      marginRight: -theme.spacing.md,
    },
  })
