import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, StyleSheet, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useTheme } from '../../../hooks/useTheme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { Avatar } from '../../common/Avatar'
import { editProfileTestIds } from './editProfileTestIds'

interface EditProfilePhotoProps {
  photoUri?: string
  name: string
  isLocked: boolean
  onPress: () => void
}

export const EditProfilePhoto: React.FC<EditProfilePhotoProps> = ({
  photoUri,
  name,
  isLocked,
  onPress,
}) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)

  return (
    <Pressable
      testID={editProfileTestIds.changePhotoButton}
      onPress={onPress}
      disabled={isLocked}
      accessibilityRole="button"
      accessibilityLabel={t('profile.edit.photo.change')}
      aria-disabled={isLocked}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <Avatar testID={editProfileTestIds.photo} size="xlarge" src={photoUri} name={name} />
      <View style={styles.cameraBadge}>
        <FontAwesome6 name="camera" size={14} color={theme.colors.onPrimary} solid />
      </View>
    </Pressable>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    button: {
      alignSelf: 'center',
      marginVertical: theme.spacing.xxl,
      borderRadius: theme.borderRadius.full,
    },
    pressed: {
      opacity: 0.7,
    },
    cameraBadge: {
      position: 'absolute',
      right: -theme.spacing.xs,
      bottom: -theme.spacing.xs,
      alignItems: 'center',
      justifyContent: 'center',
      width: 32,
      height: 32,
      borderWidth: 2,
      borderColor: theme.colors.background,
      borderRadius: theme.borderRadius.full,
      backgroundColor: theme.colors.primary,
    },
  })
