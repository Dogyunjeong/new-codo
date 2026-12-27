import React, { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { CardPressable } from '../cards/CardPressable'
import { AvatarWithName } from './AvatarWithName'

interface PersonLinkRowProps {
  name: string
  /** The grey line under the name */
  detail: string
  avatarUrl?: string
  onPress: () => void
  testID: string
  /** Sits at the end of the row, outside the part that opens the profile. */
  followButton?: ReactNode
}

/** A full-width row that opens a person's profile. */
export const PersonLinkRow: React.FC<PersonLinkRowProps> = ({
  name,
  detail,
  avatarUrl,
  onPress,
  testID,
  followButton,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  return (
    <View style={styles.row}>
      <CardPressable
        style={styles.person}
        onPress={onPress}
        accessibilityLabel={`${name}, ${detail}`}
        accessibilityHint={t('common.cards.openAuthorHint')}
        testID={testID}
      >
        <AvatarWithName name={name} detail={detail} avatarUrl={avatarUrl} />
      </CardPressable>
      {followButton}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingRight: theme.spacing.lg,
    },
    person: {
      flex: 1,
      minHeight: 56,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.sm,
    },
  })
