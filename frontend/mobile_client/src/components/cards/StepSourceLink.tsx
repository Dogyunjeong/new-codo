import type { PostSource } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { partnerAppTestIds } from '../communities/communityTestIds'
import { CardPressable } from './CardPressable'

interface StepSourceLinkProps {
  source: PostSource
  onPress: () => void
}

/** "from Woojoolearn" as a link to the app's page. Place it beside other press areas, never in one. */
export const StepSourceLink: React.FC<StepSourceLinkProps> = ({ source, onPress }) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const label = t(`common.step.source.${source}`)

  return (
    <CardPressable
      testID={partnerAppTestIds.stepSourceLink}
      onPress={onPress}
      accessibilityLabel={label}
      accessibilityHint={t('partnerApp.openHint')}
      style={styles.link}
    >
      <Text style={styles.label}>{label}</Text>
    </CardPressable>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    link: {
      minWidth: 44,
      minHeight: 44,
      maxWidth: '100%',
      justifyContent: 'center',
    },
    label: {
      ...theme.typography.caption,
      textDecorationLine: 'underline',
      color: theme.colors.secondaryText,
    },
  })
