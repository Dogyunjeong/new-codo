import { JOURNEY_CATEGORIES, type JourneyCategory } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { journeyTestIds } from '../journeyTestIds'
import { JourneyRadioGroup } from './JourneyRadioGroup'

interface JourneyCategoryFieldProps {
  selectedCategory: JourneyCategory | undefined
  onSelectCategory: (category: JourneyCategory) => void
  isLocked: boolean
}

/** Looks like the shared Pill, which can be a button or a tab but not a radio. */
export const JourneyCategoryField: React.FC<JourneyCategoryFieldProps> = ({
  selectedCategory,
  onSelectCategory,
  isLocked,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  const options = JOURNEY_CATEGORIES.map((category) => {
    const categoryName = t(`common.categories.${category}`)

    return {
      value: category,
      accessibilityLabel: categoryName,
      testID: journeyTestIds.form.categoryOption(category),
      content: (
        <Text style={[styles.name, category === selectedCategory && styles.selectedName]}>
          {categoryName}
        </Text>
      ),
    }
  })

  return (
    <JourneyRadioGroup
      label={t('journey.form.category.label')}
      options={options}
      selectedValue={selectedCategory}
      onSelect={onSelectCategory}
      isLocked={isLocked}
      verticalHitSlop={7}
      optionsStyle={styles.categories}
      optionStyle={styles.category}
      selectedOptionStyle={styles.selectedCategory}
    />
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    // The rows are far enough apart that the 44pt touch areas don't overlap.
    categories: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      columnGap: theme.spacing.sm,
      rowGap: theme.spacing.lg,
      paddingVertical: theme.spacing.xs,
    },
    category: {
      minHeight: 30,
      justifyContent: 'center',
      paddingHorizontal: 15,
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: theme.borderRadius.full,
      backgroundColor: theme.colors.background,
    },
    selectedCategory: {
      borderColor: theme.colors.primary,
      backgroundColor: theme.colors.primary,
    },
    name: {
      ...theme.typography.body,
      color: theme.colors.primaryText,
    },
    selectedName: {
      color: theme.colors.onPrimary,
    },
  })
