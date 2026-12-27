import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { getCardColors } from '../cards/cardColors'
import { SkeletonBlock } from './SkeletonBlock'

/** The shape of a StepCard with a photo. */
export const StepCardSkeleton: React.FC = () => {
  const styles = useThemedStyles(createStyles)

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <SkeletonBlock width={32} height={32} borderRadius={16} />
        <View style={styles.authorTexts}>
          <SkeletonBlock width={96} height={12} />
          <SkeletonBlock width={128} height={10} />
        </View>
      </View>

      <View style={styles.body}>
        <View style={styles.contentLines}>
          <SkeletonBlock width="100%" height={12} />
          <SkeletonBlock width="80%" height={12} />
        </View>
        <SkeletonBlock width="100%" height={192} borderRadius={8} />
        <SkeletonBlock width={200} height={24} borderRadius={12} />
        <SkeletonBlock width={240} height={12} style={styles.journeyLine} />
      </View>

      <View style={styles.actions}>
        <SkeletonBlock width={96} height={16} />
        <SkeletonBlock width={72} height={24} borderRadius={12} />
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
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      paddingHorizontal: theme.spacing.md,
      borderBottomWidth: 1,
      borderBottomColor: getCardColors(theme).divider,
    },
    authorTexts: {
      gap: theme.spacing.sm,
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
