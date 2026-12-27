import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { fontFamilies, Theme } from '../../constants/theme'
import { useStaggeredWords } from '../../hooks/auth/useStaggeredWords'
import { useThemedStyles } from '../../hooks/useThemedStyles'

interface UsernameWordBlocksProps {
  username: string
}

/** Decoration: screen readers get the whole username from the line below it. */
export const UsernameWordBlocks: React.FC<UsernameWordBlocksProps> = ({ username }) => {
  const styles = useThemedStyles(createStyles)
  const words = useStaggeredWords(username)

  return (
    <View aria-hidden style={styles.blocks}>
      {words.map((word, index) => {
        const isOutlined = index % 2 === 1

        return (
          <View key={index} style={[styles.block, isOutlined && styles.outlinedBlock]}>
            <Text style={[styles.word, isOutlined && styles.outlinedWord]}>{word}</Text>
          </View>
        )
      })}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    blocks: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      gap: theme.spacing.sm,
    },
    block: {
      minHeight: 48,
      justifyContent: 'center',
      paddingHorizontal: theme.spacing.lg,
      borderRadius: theme.borderRadius.lg,
      backgroundColor: theme.colors.primary,
    },
    outlinedBlock: {
      borderWidth: 1,
      borderColor: theme.colors.primary,
      backgroundColor: theme.colors.background,
    },
    word: {
      fontFamily: fontFamilies.medium,
      fontSize: 16,
      lineHeight: 24,
      color: theme.colors.onPrimary,
    },
    outlinedWord: {
      color: theme.colors.primaryText,
    },
  })
