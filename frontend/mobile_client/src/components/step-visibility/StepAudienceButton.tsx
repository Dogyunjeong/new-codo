import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { PrivateStepMark } from './PrivateStepMark'
import { stepVisibilityTestIds } from './stepVisibilityTestIds'

interface StepAudienceButtonProps {
  isPrivate: boolean
  /** Nobody else sees any step of a private journey, so there is nothing to choose. */
  isJourneyPrivate: boolean
  onPress: () => void
}

/** Says who can see the step and opens the choice. */
export const StepAudienceButton: React.FC<StepAudienceButtonProps> = ({
  isPrivate,
  isJourneyPrivate,
  onPress,
}) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)

  if (isJourneyPrivate) {
    return <PrivateStepMark />
  }

  const audience = t(`stepVisibility.audience.${isPrivate ? 'onlyYou' : 'everyone'}`)

  return (
    // A wrapping row of React Native ignores the margins of what it centers, so this view takes them.
    <View>
      <Pressable
        testID={stepVisibilityTestIds.audienceButton}
        onPress={() => onPress()}
        accessibilityRole="button"
        accessibilityLabel={t('stepVisibility.audience.buttonLabel', { audience })}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      >
        {isPrivate && (
          <FontAwesome6 name="lock" size={10} color={theme.colors.primaryText} solid />
        )}
        <Text style={styles.audience}>{audience}</Text>
        <FontAwesome6 name="chevron-down" size={10} color={theme.colors.primaryText} solid />
      </Pressable>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    // 44pt to press in a line of 24pt. It grows upwards, away from the text field below.
    button: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
      minWidth: 44,
      minHeight: 44,
      marginTop: -16,
      marginBottom: -4,
      paddingTop: 16,
      paddingBottom: 4,
    },
    pressed: {
      opacity: 0.7,
    },
    audience: {
      ...theme.typography.caption,
      color: theme.colors.primaryText,
    },
  })
