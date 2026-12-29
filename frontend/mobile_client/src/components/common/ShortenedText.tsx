import React from 'react'
import { Text, TextProps } from 'react-native'
import { useTextGrowth } from '../../hooks/useTextGrowth'
import { getMaxLines } from './getMaxLines'

interface ShortenedTextProps extends Omit<TextProps, 'numberOfLines'> {
  /** At the normal text size */
  maxLines: number
}

/** Text that ends in "…" after some lines. */
export const ShortenedText: React.FC<ShortenedTextProps> = ({ maxLines, ...textProps }) => {
  const textGrowth = useTextGrowth()

  return <Text {...textProps} numberOfLines={getMaxLines(maxLines, textGrowth)} />
}
