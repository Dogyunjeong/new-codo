import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { HALO_WIDTH, RING_SIZE } from './lineStrokes'

interface LineRingProps {
  /** A FontAwesome6 icon name */
  iconName: string
}

/** The ring where the next step will be. Works as a marker and at the end of a JourneyTrace. */
export const LineRing: React.FC<LineRingProps> = ({ iconName }) => {
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)

  return (
    <View aria-hidden style={styles.halo}>
      <View style={styles.ring}>
        <FontAwesome6 name={iconName} size={14} color={theme.colors.primary} solid />
      </View>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    // The negative margin keeps the halo out of the layout: the ring takes up 32px.
    halo: {
      flexShrink: 0,
      width: RING_SIZE + HALO_WIDTH * 2,
      height: RING_SIZE + HALO_WIDTH * 2,
      margin: -HALO_WIDTH,
      padding: HALO_WIDTH,
      borderRadius: theme.borderRadius.full,
      backgroundColor: theme.colors.background,
      pointerEvents: 'none',
    },
    ring: {
      width: RING_SIZE,
      height: RING_SIZE,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 2,
      borderColor: theme.colors.primary,
      borderRadius: theme.borderRadius.full,
    },
  })
