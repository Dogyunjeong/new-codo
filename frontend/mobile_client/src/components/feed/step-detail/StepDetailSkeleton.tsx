import React from 'react'
import { StyleSheet } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { SkeletonAvatarWithLines } from '../../common/SkeletonAvatarWithLines'
import { SkeletonBlock } from '../../common/SkeletonBlock'
import { SkeletonLoadingArea } from '../../common/SkeletonLoadingArea'
import { feedTestIds } from '../feedTestIds'

export const StepDetailSkeleton: React.FC = () => {
  const styles = useThemedStyles(createStyles)

  return (
    <SkeletonLoadingArea testID={feedTestIds.stepDetail.loading} style={styles.skeleton}>
      <SkeletonAvatarWithLines
        avatarSize={32}
        firstLine={{ width: 96, height: 12 }}
        secondLine={{ width: 144, height: 10 }}
        style={styles.author}
      />
      <SkeletonBlock width="100%" height={12} style={styles.firstLine} />
      <SkeletonBlock width="80%" height={12} style={styles.secondLine} />
      <SkeletonBlock width="100%" height={192} style={styles.photo} />
      <SkeletonBlock width={200} height={24} radius="full" style={styles.hashtags} />
      <SkeletonBlock width={280} height={12} style={styles.journey} />
      <SkeletonBlock width={200} height={16} style={styles.actions} />
      <SkeletonBlock width="100%" height={88} style={styles.quote} />
    </SkeletonLoadingArea>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    skeleton: {
      flex: 1,
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.sm,
      overflow: 'hidden',
    },
    author: {
      minHeight: 48,
    },
    firstLine: {
      marginTop: theme.spacing.sm,
    },
    secondLine: {
      marginTop: theme.spacing.sm,
    },
    photo: {
      marginTop: theme.spacing.lg,
    },
    hashtags: {
      marginTop: theme.spacing.md,
    },
    journey: {
      marginTop: theme.spacing.xl,
    },
    actions: {
      marginTop: theme.spacing.xxxl,
    },
    quote: {
      marginTop: theme.spacing.xl,
    },
  })
