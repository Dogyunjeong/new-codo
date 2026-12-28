import React from 'react'
import Svg, { Circle, Path } from 'react-native-svg'
import { useTheme } from '../../hooks/useTheme'

const BENDS = {
  down: { path: 'M11 1Q0 14 11 27', markerX: 5.5 },
  up: { path: 'M3 1Q14 14 3 27', markerX: 8.5 },
}

interface MomentBendProps {
  moment: 'up' | 'down'
}

/** The way the journey's line bends at such a step: left for down, right for up. */
export const MomentBend: React.FC<MomentBendProps> = ({ moment }) => {
  const theme = useTheme()
  const { path, markerX } = BENDS[moment]

  return (
    <Svg width={14} height={28} viewBox="0 0 14 28" fill="none" aria-hidden>
      <Path d={path} stroke={theme.colors.primary} strokeWidth={2} strokeLinecap="round" />
      <Circle cx={markerX} cy={14} r={4} fill={theme.colors.primary} />
    </Svg>
  )
}
