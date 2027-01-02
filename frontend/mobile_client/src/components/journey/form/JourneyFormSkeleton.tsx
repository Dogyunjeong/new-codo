import React from 'react'
import { StyleSheet, View } from 'react-native'
import { testIds } from '../../../constants/testIds'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { SkeletonBlock } from '../../common/SkeletonBlock'
import { SkeletonLoadingArea } from '../../common/SkeletonLoadingArea'

/** The heights of the title, description, category, community and visibility fields */
const FIELDS = [
  { name: 'title', height: 48 },
  { name: 'description', height: 114 },
  { name: 'category', height: 84 },
  { name: 'community', height: 78 },
  { name: 'visibility', height: 100 },
]

/** Grey blocks in the shape of the form, while the journey loads. */
export const JourneyFormSkeleton: React.FC = () => {
  const styles = useThemedStyles(createStyles)

  return (
    <SkeletonLoadingArea testID={testIds.common.loadingIndicator} style={styles.skeleton}>
      {FIELDS.map(({ name, height }) => (
        <View key={name} style={styles.field}>
          <SkeletonBlock width={96} height={20} />
          <SkeletonBlock width="100%" height={height} />
        </View>
      ))}
    </SkeletonLoadingArea>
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
