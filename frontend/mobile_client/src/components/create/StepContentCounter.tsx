import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text } from 'react-native'
import { Theme } from '../../constants/theme'
import { useIosAnnouncement } from '../../hooks/create/useIosAnnouncement'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { createTestIds } from './createTestIds'
import { STEP_CONTENT_MAX_LENGTH } from './newStepTypes'

/** Screen readers hear the count only when the limit is near. */
const ANNOUNCED_FROM_LENGTH = 450
const TYPING_PAUSE_MS = 1000

interface StepContentCounterProps {
  contentLength: number
}

export const StepContentCounter: React.FC<StepContentCounterProps> = ({ contentLength }) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const counts = { used: contentLength, maxLength: STEP_CONTENT_MAX_LENGTH }
  const label = t('create.content.counterLabel', counts)
  const isAnnounced = contentLength >= ANNOUNCED_FROM_LENGTH

  useIosAnnouncement(isAnnounced ? label : null, TYPING_PAUSE_MS)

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
