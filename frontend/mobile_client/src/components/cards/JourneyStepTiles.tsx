import type { StepExcerpt } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { ScrollView, StyleSheet, Text } from 'react-native'
import { testIds } from '../../constants/testIds'
import { Theme } from '../../constants/theme'
import { useTextGrowth } from '../../hooks/useTextGrowth'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { getStepShortText } from '../step-line/getStepShortText'
import { getCardColors } from './cardColors'
import { CardPressable } from './CardPressable'

interface JourneyStepTilesProps {
  journeySteps: StepExcerpt[]
  onStepPress?: (stepId: string) => void
}

/** At the normal text size; it grows with the text. */
const TILE_SIZE = 96

/** The steps that led to this one, as tiles in a row that scrolls sideways. */
export const JourneyStepTiles: React.FC<JourneyStepTilesProps> = ({ journeySteps, onStepPress }) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const tileSize = TILE_SIZE * useTextGrowth()

  if (journeySteps.length === 0) {
    return null
  }

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tiles}>
      {journeySteps.map(({ stepId, excerpt, hasPhotos }) => {
        const text = getStepShortText({ text: excerpt, hasPhotos }, t)

        return (
          <CardPressable
            key={stepId}
            style={[styles.tile, { width: tileSize, height: tileSize }]}
            onPress={onStepPress && (() => onStepPress(stepId))}
            accessibilityLabel={t('common.cards.earlierStep', { text })}
            accessibilityHint={t('common.cards.openStepHint')}
            testID={testIds.feed.journeyStepTile(stepId)}
          >
            <Text style={styles.text} numberOfLines={4}>
              {text}
            </Text>
          </CardPressable>
        )
      })}
    </ScrollView>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    tiles: {
      gap: theme.spacing.sm,
    },
    tile: {
      alignItems: 'center',
      justifyContent: 'center',
      padding: theme.spacing.sm,
      borderRadius: theme.borderRadius.lg,
      backgroundColor: getCardColors(theme).tile,
    },
    text: {
      ...theme.typography.caption,
      textAlign: 'center',
      color: getCardColors(theme).onTile,
    },
  })
