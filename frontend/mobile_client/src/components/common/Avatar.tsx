import { FontAwesome6 } from '@expo/vector-icons'
import { Image } from 'expo-image'
import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'

export type AvatarSize = 'small' | 'medium' | 'large' | 'xlarge'

export interface AvatarProps {
  size?: AvatarSize
  src?: string
  name?: string
  border?: boolean
  style?: StyleProp<ViewStyle>
  testID?: string
}

const AVATAR_DIMENSIONS: Record<AvatarSize, number> = {
  small: 24,
  medium: 32,
  large: 40,
  xlarge: 80,
}

/** Drawn avatars are black lines on a transparent picture, so they need white in dark mode too. */
const PICTURE_BACKGROUND_COLOR = '#FFFFFF'

// Array.from keeps an emoji or other two-unit character whole.
const getFirstCharacter = (word: string) => Array.from(word)[0]

const getInitials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 0)
    .slice(0, 2)
    .map(getFirstCharacter)
    .join('')
    .toUpperCase()

export const Avatar: React.FC<AvatarProps> = ({
  size = 'large',
  src,
  name = '',
  border = false,
  style,
  testID,
}) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)
  // Remembering which address failed lets a new `src` load without a reset.
  const [failedSrc, setFailedSrc] = useState<string>()

  const dimension = AVATAR_DIMENSIONS[size]
  const initials = getInitials(name)
  const hasPicture = Boolean(src) && src !== failedSrc

  const renderContent = () => {
    if (hasPicture) {
      return (
        <Image
          source={{ uri: src }}
          style={styles.picture}
          contentFit="cover"
          recyclingKey={src}
          onError={() => setFailedSrc(src)}
        />
      )
    }

    if (initials) {
      return (
        <Text
          style={[styles.initials, { fontSize: dimension * 0.4, lineHeight: dimension * 0.5 }]}
          allowFontScaling={false}
        >
          {initials}
        </Text>
      )
    }

    return (
      <FontAwesome6 name="user" size={dimension * 0.5} color={theme.colors.secondaryText} solid />
    )
  }

  return (
    <View
      testID={testID}
      accessible={initials.length > 0}
      accessibilityRole="image"
      accessibilityLabel={initials ? t('common.avatarLabel', { name: name.trim() }) : undefined}
      aria-hidden={initials.length === 0}
      style={[
        styles.container,
        { width: dimension, height: dimension, borderRadius: dimension / 2 },
        !hasPicture && initials.length > 0 && styles.initialsBackground,
        border && styles.border,
        style,
      ]}
    >
      {renderContent()}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      flexShrink: 0,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
      backgroundColor: theme.colors.surfaceMuted,
    },
    border: {
      borderWidth: 2,
      borderColor: theme.colors.background,
    },
    picture: {
      width: '100%',
      height: '100%',
      backgroundColor: PICTURE_BACKGROUND_COLOR,
    },
    initialsBackground: {
      backgroundColor: theme.colors.primary,
    },
    initials: {
      ...theme.typography.userName,
      color: theme.colors.onPrimary,
    },
  })
