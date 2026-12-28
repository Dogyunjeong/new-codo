import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { CardPressable } from '../cards/CardPressable'
import { LinePosition, LineRow } from '../line'
import { QuietLine } from './QuietLine'

interface InspiredByQuoteProps {
  quote: string
  position: LinePosition
  isBeforeFirstStep: boolean
  onPress?: () => void
}

/** The first two lines of the step that inspired the one below. */
export const InspiredByQuote: React.FC<InspiredByQuoteProps> = ({
  quote,
  position,
  isBeforeFirstStep,
  onPress,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  return (
    <LineRow position={position} leaves={isBeforeFirstStep ? 'none' : position}>
      {isBeforeFirstStep && <QuietLine position={position} />}
      <CardPressable
        style={styles.quote}
        onPress={onPress}
        accessibilityLabel={quote}
        accessibilityHint={t('common.cards.openStepHint')}
      >
        <Text style={styles.text} numberOfLines={2}>
          {quote}
        </Text>
      </CardPressable>
    </LineRow>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    quote: {
      minHeight: 44,
      paddingBottom: theme.spacing.md,
    },
    text: {
      ...theme.typography.body,
      color: theme.colors.secondaryText,
    },
  })
