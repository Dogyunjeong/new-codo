import { JOURNEY_CATEGORIES, type JourneyCategory } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { Pill } from '../common/Pill'
import { StateNotice } from '../common/StateNotice'
import { searchTestIds } from './discoverTestIds'

interface SearchStartViewProps {
  onCategoryPress: (category: JourneyCategory) => void
}

/** What Search shows before anything is typed. */
export const SearchStartView: React.FC<SearchStartViewProps> = ({ onCategoryPress }) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  return (
    <StateNotice
      testID={searchTestIds.startState}
      iconName="magnifying-glass"
      title={t('discover.search.start.title', { appName: t('common.appName') })}
      message={t('discover.search.start.message')}
      action={
        <View style={styles.categories}>
          <Text style={styles.categoriesTitle}>{t('discover.search.start.categories')}</Text>
          <View style={styles.pills}>
            {JOURNEY_CATEGORIES.map((category) => (
              <Pill
                key={category}
                testID={searchTestIds.categoryPill(category)}
                label={t(`common.categories.${category}`)}
                size="medium"
                onPress={() => onCategoryPress(category)}
              />
            ))}
          </View>
        </View>
      }
    />
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    categories: {
      alignItems: 'center',
      gap: theme.spacing.lg,
      maxWidth: 360,
      marginTop: theme.spacing.sm,
    },
    categoriesTitle: {
      ...theme.typography.body,
      textAlign: 'center',
      color: theme.colors.secondaryText,
    },
    pills: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      columnGap: theme.spacing.sm,
      // The pills' touch areas reach 7px above and below them.
      rowGap: 14,
    },
  })
