import React, { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { StyleProp, ViewStyle } from 'react-native'
import { CardPressable } from './CardPressable'

interface JourneyPressableProps {
  onPress?: () => void
  /** What a screen reader reads out, in this order; empty parts are left out. */
  labelParts: (string | false | null | undefined)[]
  testID?: string
  style: StyleProp<ViewStyle>
  children: ReactNode
}

/** The press area of every card or row that opens a journey. */
export const JourneyPressable: React.FC<JourneyPressableProps> = ({
  onPress,
  labelParts,
  testID,
  style,
  children,
}) => {
  const { t } = useTranslation()

  return (
    <CardPressable
      testID={testID}
      onPress={onPress}
      accessibilityLabel={labelParts.filter(Boolean).join(', ')}
      accessibilityHint={t('common.cards.openJourneyHint')}
      style={style}
    >
      {children}
    </CardPressable>
  )
}
