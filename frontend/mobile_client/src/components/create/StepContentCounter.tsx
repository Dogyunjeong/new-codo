import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text } from 'react-native'
import { Theme } from '../../constants/theme'
import { getCounterAnnouncement } from '../../hooks/create/getCounterAnnouncement'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { createTestIds } from './createTestIds'
import { STEP_CONTENT_MAX_LENGTH } from './newStepTypes'

interface StepContentCounterProps {
  usedCharacters: number
}

export const StepContentCounter: React.FC<StepContentCounterProps> = ({ usedCharacters }) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const counts = { used: usedCharacters, maxLength: STEP_CONTENT_MAX_LENGTH }
  const label = t('create.content.counterLabel', counts)
  const isAnnounced = getCounterAnnouncement(usedCharacters, t) !== null

  return (
    <Text
      testID={createTestIds.contentCounter}
      accessibilityLabel={label}
      aria-live={isAnnounced ? 'polite' : 'off'}
      style={styles.counter}
    >
      {t('create.content.counter', counts)}
    </Text>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    counter: {
      ...theme.typography.caption,
      marginLeft: 'auto',
      color: theme.colors.secondaryText,
    },
  })
