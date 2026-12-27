import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { testIds } from '../../../constants/testIds'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { JourneySkeletonBlock } from '../JourneySkeletonBlock'

/** The heights of the title, description, category and visibility fields */
const FIELDS = [
  { name: 'title', height: 48 },
  { name: 'description', height: 114 },
  { name: 'category', height: 84 },
  { name: 'visibility', height: 100 },
]

/** Grey blocks in the shape of the form, while the journey loads. */
export const JourneyFormSkeleton: React.FC = () => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  return (
    <View
      testID={testIds.common.loadingIndicator}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t('common.loading')}
      aria-busy
      style={styles.skeleton}
    >
      {FIELDS.map(({ name, height }) => (
        <View key={name} style={styles.field}>
          <JourneySkeletonBlock width={96} height={20} />
          <JourneySkeletonBlock width="100%" height={height} />
        </View>
      ))}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    skeleton: {
      gap: theme.spacing.xxl,
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.xl,
    },
    field: {
      gap: theme.spacing.sm,
    },
  })
