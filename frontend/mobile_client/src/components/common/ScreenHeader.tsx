import React, { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { IconButton } from './IconButton'

export interface ScreenHeaderProps {
  title: string
  onBackPress?: () => void
  /** For screens that open as a modal */
  onClosePress?: () => void
  rightContent?: ReactNode
  /** The buttons' testIDs start with it: `-back-button` and `-close-button`. */
  testID?: string
}

/** The screen adds the safe area above it. */
export const ScreenHeader: React.FC<ScreenHeaderProps> = ({
  title,
  onBackPress,
  onClosePress,
  rightContent,
  testID = 'screen-header',
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  return (
    <View testID={testID} style={styles.header}>
      <View style={styles.leftSide}>
        {onBackPress && (
          <IconButton
            testID={`${testID}-back-button`}
            iconName="chevron-left"
            accessibilityLabel={t('common.actions.goBack')}
            onPress={onBackPress}
          />
        )}
        {onClosePress && (
          <IconButton
            testID={`${testID}-close-button`}
            iconName="xmark"
            accessibilityLabel={t('common.actions.close')}
            onPress={onClosePress}
          />
        )}
      </View>
      <Text
        accessibilityRole="header"
        numberOfLines={1}
        style={[styles.title, Boolean(rightContent) && styles.titleBesideRightContent]}
      >
        {title}
      </Text>
      <View style={styles.rightSide}>{rightContent}</View>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: 56,
      paddingHorizontal: theme.spacing.xs,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
      backgroundColor: theme.colors.background,
    },
    // Both sides grow equally, which keeps the title in the centre.
    leftSide: {
      flex: 1,
      flexDirection: 'row',
      justifyContent: 'flex-start',
    },
    rightSide: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'flex-end',
      paddingRight: theme.spacing.md,
    },
    title: {
      ...theme.typography.screenHeader,
      maxWidth: '70%',
      textAlign: 'center',
      color: theme.colors.primaryText,
    },
    // Leaves enough width for a button such as Share on a narrow phone.
    titleBesideRightContent: {
      maxWidth: '50%',
    },
  })
