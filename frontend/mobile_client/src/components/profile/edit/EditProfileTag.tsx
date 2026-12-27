import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useTheme } from '../../../hooks/useTheme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { editProfileTestIds } from './editProfileTestIds'

interface EditProfileTagProps {
  interest: string
  label: string
  isLocked: boolean
  onRemove: () => void
}

/**
 * The pill is 24pt high, but the tag takes 44pt: Android ignores touches outside
 * a view, so the remove button's touch area has to fit inside it.
 */
export const EditProfileTag: React.FC<EditProfileTagProps> = ({
  interest,
  label,
  isLocked,
  onRemove,
}) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)

  return (
    <View style={styles.tag}>
      <View style={styles.pill} />
      <Text style={styles.label} numberOfLines={1}>
        {label}
      </Text>
      <Pressable
        testID={editProfileTestIds.removeTagButton(interest)}
        onPress={onRemove}
        disabled={isLocked}
        accessibilityRole="button"
        accessibilityLabel={t('profile.edit.tags.remove', { tag: label })}
        aria-disabled={isLocked}
        style={({ pressed }) => [styles.removeButton, pressed && styles.pressed]}
      >
        <FontAwesome6 name="xmark" size={12} color={theme.colors.primaryText} solid />
      </Pressable>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    tag: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: 44,
      maxWidth: '100%',
    },
    // Ends 8pt before the tag does, which is the gap to the next pill.
    pill: {
      position: 'absolute',
      top: 10,
      bottom: 10,
      left: 0,
      right: theme.spacing.sm,
      borderRadius: theme.borderRadius.full,
      backgroundColor: theme.colors.surfaceMuted,
    },
    label: {
      ...theme.typography.caption,
      flexShrink: 1,
      paddingVertical: 14,
      paddingLeft: theme.spacing.md,
      color: theme.colors.primaryText,
    },
    removeButton: {
      alignSelf: 'stretch',
      alignItems: 'center',
      justifyContent: 'center',
      width: 44,
      marginLeft: -theme.spacing.sm,
    },
    pressed: {
      opacity: 0.7,
    },
  })
