import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { getCardColors } from '../cards/cardColors'
import { SkeletonAvatarWithLines } from '../common/SkeletonAvatarWithLines'
import { SkeletonBlock } from '../common/SkeletonBlock'

/** The shape of a StepCard with a photo. */
export const StepCardSkeleton: React.FC = () => {
  const styles = useThemedStyles(createStyles)

  return (
    <View style={styles.card}>
      <SkeletonAvatarWithLines
        avatarSize={32}
        firstLine={{ width: 96, height: 12 }}
        secondLine={{ width: 128, height: 10 }}
        style={styles.header}
      />

      <View style={styles.body}>
        <View style={styles.contentLines}>
          <SkeletonBlock width="100%" height={12} />
          <SkeletonBlock width="80%" height={12} />
        </View>
        <SkeletonBlock width="100%" height={192} radius="lg" />
        <SkeletonBlock width={200} height={24} radius="full" />
        <SkeletonBlock width={240} height={12} style={styles.journeyLine} />
      </View>

      <View style={styles.actions}>
        <SkeletonBlock width={96} height={16} />
        <SkeletonBlock width={72} height={24} radius="full" />
      </View>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    card: {
      ...theme.shadows.sm,
      borderRadius: theme.borderRadius.lg,
      backgroundColor: getCardColors(theme).card,
    },
    header: {
      minHeight: 61,
      paddingHorizontal: theme.spacing.md,
      borderBottomWidth: 1,
      borderBottomColor: getCardColors(theme).divider,
    },
    body: {
      gap: theme.spacing.md,
      padding: theme.spacing.md,
    },
    contentLines: {
      gap: theme.spacing.sm,
    },
    journeyLine: {
      marginVertical: theme.spacing.xs,
    },
    actions: {
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: theme.spacing.md,
      borderTopWidth: 1,
      borderTopColor: getCardColors(theme).divider,
    },
  })
