import { JOURNEY_CATEGORIES, type JourneyCategory } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import type { Theme } from '../../../../constants/theme'
import { useThemedStyles } from '../../../../hooks/useThemedStyles'
import { Button } from '../../../common/Button'
import { Pill } from '../../../common/Pill'
import { LineRow } from '../../../line'
import { journeyLineTestIds } from './journeyLineTestIds'

interface JourneyCategoryQuestionProps {
  isSaving: boolean
  onCategoryPress: (category: JourneyCategory) => void
  onNotNowPress: () => void
}

/** Asked once, below the first step of a new journey, in place of the next step prompt */
export const JourneyCategoryQuestion: React.FC<JourneyCategoryQuestionProps> = ({
  isSaving,
  onCategoryPress,
  onNotNowPress,
}) => {
  const styles = useThemedStyles(createStyles)
  const { t } = useTranslation()

  return (
    <LineRow
      position="middle"
      leaves="open"
      contentStyle={styles.content}
      testID={journeyLineTestIds.categoryQuestion}
    >
      <Text style={styles.title} accessibilityRole="header">
        {t('journey.detail.categoryQuestion.title')}
      </Text>
      <Text style={styles.message}>{t('journey.detail.categoryQuestion.message')}</Text>
      <View style={[styles.categories, isSaving && styles.categoriesSaving]}>
        {JOURNEY_CATEGORIES.map((category) => (
          <Pill
            key={category}
            label={t(`common.categories.${category}`)}
            disabled={isSaving}
            onPress={() => onCategoryPress(category)}
            accessibilityRole="button"
            testID={journeyLineTestIds.categoryOption(category)}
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
        testID={journeyLineTestIds.categoryNotNowButton}
      />
    </LineRow>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    content: {
      paddingTop: 28,
      paddingBottom: 32,
    },
    title: {
      ...theme.typography.question,
      color: theme.colors.primaryText,
    },
    message: {
      ...theme.typography.body,
      marginTop: theme.spacing.xs,
      color: theme.colors.secondaryText,
    },
    categories: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      columnGap: theme.spacing.sm,
      rowGap: 14,
      marginTop: 23,
      marginBottom: 15,
    },
    categoriesSaving: {
      opacity: 0.5,
    },
    notNowButton: {
      alignSelf: 'flex-start',
    },
  })
