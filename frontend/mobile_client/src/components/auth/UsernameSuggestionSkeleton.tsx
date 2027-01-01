import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { SkeletonBlock } from '../common/SkeletonBlock'
import { SkeletonLoadingArea } from '../common/SkeletonLoadingArea'
import { authTestIds } from './authTestIds'

const BLOCK_WIDTHS = [76, 68, 80]

/** Holds the place of the word blocks and the username until the first one is made. */
export const UsernameSuggestionSkeleton: React.FC = () => {
  const styles = useThemedStyles(createStyles)

  return (
    <SkeletonLoadingArea testID={authTestIds.usernameSuggestionLoading} style={styles.skeleton}>
      <View style={styles.blocks}>
        {BLOCK_WIDTHS.map((width) => (
          <SkeletonBlock key={width} width={width} height={48} radius="lg" style={styles.block} />
        ))}
      </View>
      <SkeletonBlock width={160} height={24} radius="lg" />
    </SkeletonLoadingArea>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    skeleton: {
      alignItems: 'center',
      gap: theme.spacing.lg,
    },
    blocks: {
      flexDirection: 'row',
      gap: theme.spacing.sm,
    },
    block: {
      flexShrink: 1,
    },
  })
