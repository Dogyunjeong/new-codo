import React from 'react'
import { StyleSheet, Text } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { PrivateStepMark } from '../step-visibility/PrivateStepMark'
import { StepAudienceButton } from '../step-visibility/StepAudienceButton'
import type { Theme } from '../../constants/theme'

interface NewStepAudienceProps {
  isPrivate: boolean
  /** Every step of a private journey is private, so there is nothing to choose */
  isPrivateJourney: boolean
  isDisabled: boolean
  onPress: () => void
}

export const NewStepAudience: React.FC<NewStepAudienceProps> = ({
  isPrivate,
  isPrivateJourney,
  isDisabled,
  onPress,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  if (isPrivateJourney) {
    return <PrivateStepMark />
  }

  if (isDisabled) {
    return (
      <Text style={styles.audience}>
        {isPrivate ? t('stepVisibility.audience.onlyYou') : t('stepVisibility.audience.everyone')}
      </Text>
    )
  }

  return <StepAudienceButton isPrivate={isPrivate} onPress={onPress} />
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    audience: {
      ...theme.typography.caption,
      color: theme.colors.secondaryText,
    },
  })
