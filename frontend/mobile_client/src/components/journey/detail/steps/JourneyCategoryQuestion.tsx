import { JOURNEY_CATEGORIES, type JourneyCategory } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import type { Theme } from '../../../../constants/theme'
import { useThemedStyles } from '../../../../hooks/useThemedStyles'
import { Button } from '../../../common/Button'
import { Pill } from '../../../common/Pill'
import { JourneyNoteCard } from '../../JourneyNoteCard'
import { journeyStepsTestIds } from './journeyStepsTestIds'

interface JourneyCategoryQuestionProps {
  isSaving: boolean
  onCategoryPress: (category: JourneyCategory) => void
  onNotNowPress: () => void
}

/** Asked once, below the first step of a new journey, until it has an answer */
export const JourneyCategoryQuestion: React.FC<JourneyCategoryQuestionProps> = ({
  isSaving,
  onCategoryPress,
  onNotNowPress,
}) => {
  const styles = useThemedStyles(createStyles)
  const { t } = useTranslation()

  return (
    <JourneyNoteCard
      title={t('journey.detail.categoryQuestion.title')}
      message={t('journey.detail.categoryQuestion.message')}
      testID={journeyStepsTestIds.categoryQuestion}
    >
      <View style={[styles.categories, isSaving && styles.categoriesSaving]}>
        {JOURNEY_CATEGORIES.map((category) => (
          <Pill
            key={category}
            label={t(`common.categories.${category}`)}
            disabled={isSaving}
            onPress={() => onCategoryPress(category)}
            accessibilityRole="button"
            testID={journeyStepsTestIds.categoryOption(category)}
          />
        ))}
      </View>
      <Button
        title={t('journey.detail.categoryQuestion.notNow')}
        variant="ghost"
        size="medium"
        disabled={isSaving}
        onPress={onNotNowPress}
        style={styles.notNowButton}
        testID={journeyStepsTestIds.categoryNotNowButton}
      />
    </JourneyNoteCard>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    categories: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      columnGap: theme.spacing.sm,
      rowGap: 14,
    },
    categoriesSaving: {
      opacity: 0.5,
    },
    notNowButton: {
      alignSelf: 'flex-start',
    },
  })
