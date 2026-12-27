import React, { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { StyleProp, View, ViewStyle } from 'react-native'

interface SkeletonLoadingAreaProps {
  children: ReactNode
  testID?: string
  style?: StyleProp<ViewStyle>
}

/** Holds the skeleton of a screen or section. Screen readers hear all of it as one "Loading". */
export const SkeletonLoadingArea: React.FC<SkeletonLoadingAreaProps> = ({
  children,
  testID,
  style,
}) => {
  const { t } = useTranslation()

  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t('common.loading')}
      aria-busy
      style={style}
    >
      {children}
    </View>
  )
}
