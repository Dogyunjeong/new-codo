import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text } from 'react-native'
import { Theme } from '../../constants/theme'
import { getCounterAnnouncement } from '../../hooks/create/getCounterAnnouncement'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { createTestIds } from './createTestIds'

interface StepContentCounterProps {
  usedCharacters: number
  maxCharacters: number
}

export const StepContentCounter: React.FC<StepContentCounterProps> = ({
  usedCharacters,
  maxCharacters,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const counts = { used: usedCharacters, maxLength: maxCharacters }
  const label = t('create.content.counterLabel', counts)
  const isAnnounced = getCounterAnnouncement(usedCharacters, maxCharacters, t) !== null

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
