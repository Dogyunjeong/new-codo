import type { AuthorDetails } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { IconButton } from '../../common/IconButton'
import { getPersonName } from '../../people/personNames'
import { blockingTestIds } from './blockingTestIds'

interface OtherProfileMenuButtonProps {
  person: AuthorDetails
  onPress: () => void
}

/** The three dots in the header of another person's profile. */
export const OtherProfileMenuButton: React.FC<OtherProfileMenuButtonProps> = ({
  person,
  onPress,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  return (
    <IconButton
      iconName="ellipsis-vertical"
      accessibilityLabel={t('profile.blocking.menu.openLabel', { name: getPersonName(person) })}
      onPress={onPress}
      style={styles.button}
      testID={blockingTestIds.menuButton}
    />
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    // As far from the edge as the back button
    button: {
      marginRight: -theme.spacing.md,
    },
  })
