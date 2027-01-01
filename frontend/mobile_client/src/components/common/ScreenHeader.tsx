import React, { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { MAX_TEXT_GROWTH_IN_BARS } from '../../constants/textGrowth'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { IconButton } from './IconButton'
import { ScreenHeaderTitleLink, ScreenHeaderTitleLinkProps } from './ScreenHeaderTitleLink'

export interface ScreenHeaderProps {
  title: string
  /** Makes the title pressable and wider. Beside it, each side has room for one icon button. */
  titleLink?: Omit<ScreenHeaderTitleLinkProps, 'title' | 'testID'>
  onBackPress?: () => void
  /** For screens that open as a modal */
  onClosePress?: () => void
  rightContent?: ReactNode
  /** The buttons' testIDs start with it: `-back-button`, `-close-button` and `-title-link`. */
  testID?: string
}

/** The screen adds the safe area above it. */
export const ScreenHeader: React.FC<ScreenHeaderProps> = ({
  title,
  titleLink,
  onBackPress,
  onClosePress,
  rightContent,
  testID = 'screen-header',
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles, MAX_TEXT_GROWTH_IN_BARS)

  return (
    <View testID={testID} style={styles.header}>
      <View style={[styles.leftSide, titleLink && styles.sideOfTitleLink]}>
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
      {titleLink && (
        <ScreenHeaderTitleLink {...titleLink} title={title} testID={`${testID}-title-link`} />
      )}
      {!titleLink && (
        <Text
          accessibilityRole="header"
          numberOfLines={1}
          style={[styles.title, Boolean(rightContent) && styles.titleBesideRightContent]}
        >
          {title}
        </Text>
      )}
      <View style={[styles.rightSide, titleLink && styles.sideOfTitleLink]}>{rightContent}</View>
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
    // As wide as an icon button at least, so a long title gives way and not the buttons.
    sideOfTitleLink: {
      flexBasis: 44,
      flexShrink: 0,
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
