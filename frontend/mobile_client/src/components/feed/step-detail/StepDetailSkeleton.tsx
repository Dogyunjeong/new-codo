import React from 'react'
import { StyleSheet } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { SkeletonBlock } from '../../common/SkeletonBlock'
import { SkeletonLoadingArea } from '../../common/SkeletonLoadingArea'
import { LineRow } from '../../line'
import { feedTestIds } from '../feedTestIds'

const AUTHOR_FACE_SIZE = 32
const AUTHOR_FACE_CENTER = 22

/** The shape of a loading step: the step before it, then the step itself, on the open line. */
export const StepDetailSkeleton: React.FC = () => {
  const styles = useThemedStyles(createStyles)

  return (
    <SkeletonLoadingArea testID={feedTestIds.stepDetail.loading} style={styles.skeleton}>
      <LineRow position="middle" enters="none" contentStyle={styles.previousStep}>
        <SkeletonBlock width="80%" height={14} />
        <SkeletonBlock width={96} height={12} />
      </LineRow>
      <LineRow
        position="middle"
        leaves="none"
        marker={<SkeletonBlock width={AUTHOR_FACE_SIZE} height={AUTHOR_FACE_SIZE} radius="full" />}
        markerTop={AUTHOR_FACE_CENTER}
        contentStyle={styles.step}
      >
        <SkeletonBlock width={96} height={12} />
        <SkeletonBlock width={144} height={10} />
        <SkeletonBlock width="100%" height={12} />
        <SkeletonBlock width="80%" height={12} />
        <SkeletonBlock width="100%" height={192} />
      </LineRow>
    </SkeletonLoadingArea>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    skeleton: {
      flex: 1,
      paddingTop: theme.spacing.lg,
      overflow: 'hidden',
    },
    previousStep: {
      gap: theme.spacing.sm,
      paddingBottom: theme.spacing.xl,
    },
    step: {
      gap: theme.spacing.sm,
      paddingTop: theme.spacing.sm,
    },
  })
