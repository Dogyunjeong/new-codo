import React from 'react'
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useIosAnnouncement } from '../../hooks/create/useIosAnnouncement'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { LineRow, type LinePosition } from '../line'
import { InspiredByRow } from '../step-line'
import { createTestIds } from './createTestIds'
import type { NewStepInspiration as Inspiration } from './newStepTypes'
import type { Theme } from '../../constants/theme'

interface NewStepInspirationProps {
  inspiration: Inspiration | null
  isLoading: boolean
  hasFailed: boolean
  position: LinePosition
  /** False when the line starts at the step being written */
  hasStepAbove: boolean
  onRemove: () => void
  isDisabled: boolean
}

/** The step that led to this one, on the line between the last step and the new one. */
export const NewStepInspiration: React.FC<NewStepInspirationProps> = ({
  inspiration,
  isLoading,
  hasFailed,
  position,
  hasStepAbove,
  onRemove,
  isDisabled,
}) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)
  const isFailureShown = !inspiration && !isLoading && hasFailed

  useIosAnnouncement(isFailureShown ? t('create.inspiration.unavailable') : null)

  if (inspiration) {
    return (
      <View testID={createTestIds.inspirationQuote}>
        <InspiredByRow
          authorName={inspiration.authorDisplayName || inspiration.authorUsername}
          authorAvatarUrl={inspiration.authorAvatarUrl}
          quote={inspiration.excerpt}
          position={position}
          isBeforeFirstStep={!hasStepAbove}
          onRemovePress={onRemove}
          isRemoveDisabled={isDisabled}
          removeButtonTestID={createTestIds.removeInspirationButton}
        />
      </View>
    )
  }

  if (isLoading) {
    return (
      <PassingLineRow position={position} hasStepAbove={hasStepAbove}>
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={t('create.inspiration.loading')}
          aria-busy
          style={styles.message}
        >
          <ActivityIndicator size="small" color={theme.colors.secondaryText} />
          <Text style={styles.messageText}>{t('create.inspiration.loading')}</Text>
        </View>
      </PassingLineRow>
    )
  }

  if (isFailureShown) {
    return (
      <PassingLineRow position={position} hasStepAbove={hasStepAbove}>
        <View accessibilityRole="alert" aria-live="polite" style={styles.message}>
          <Text style={styles.messageText}>{t('create.inspiration.unavailable')}</Text>
        </View>
      </PassingLineRow>
    )
  }

  return null
}

interface PassingLineRowProps {
  position: LinePosition
  hasStepAbove: boolean
  children: React.ReactNode
}

/** A message the line runs past; without a step above there is no line to draw yet. */
const PassingLineRow: React.FC<PassingLineRowProps> = ({ position, hasStepAbove, children }) => (
  <LineRow
    position={position}
    enters={hasStepAbove ? 'solid' : 'none'}
    leaves={hasStepAbove ? position : 'none'}
  >
    {children}
  </LineRow>
)

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    message: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      minHeight: 44,
    },
    messageText: {
      ...theme.typography.caption,
      flexShrink: 1,
      color: theme.colors.secondaryText,
    },
  })
