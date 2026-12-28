import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import type { LineMarkerKind } from './lineRowTypes'
import { HALO_WIDTH, LINE_WIDTH } from './lineStrokes'

interface LineMarkerProps {
  marker: LineMarkerKind
}

/** What marks a step on the line. */
export const LineMarker: React.FC<LineMarkerProps> = ({ marker }) => {
  const styles = useThemedStyles(createStyles)

  switch (marker) {
    case 'dot':
      return <View style={styles.dot} />
    case 'turningPoint':
      return <View style={[styles.dot, styles.turningPoint]} />
    case 'hollow':
      return <View style={[styles.dot, styles.hollow]} />
    default:
      return <View style={styles.halo}>{marker}</View>
  }
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    dot: {
      width: 12,
      height: 12,
      borderRadius: theme.borderRadius.full,
      backgroundColor: theme.colors.primary,
    },
    turningPoint: {
      width: 18,
      height: 18,
    },
    hollow: {
      width: 16,
      height: 16,
      borderWidth: LINE_WIDTH,
      borderColor: theme.colors.primary,
      backgroundColor: theme.colors.background,
    },
    halo: {
      padding: HALO_WIDTH,
      borderRadius: theme.borderRadius.full,
      backgroundColor: theme.colors.background,
    },
  })
