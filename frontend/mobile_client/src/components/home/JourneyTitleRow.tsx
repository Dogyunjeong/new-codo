import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { fontFamilies, Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { CardPressable } from '../cards/CardPressable'

interface Props {
  /** Missing for a step without a journey: the row then only holds its button */
  title?: string
  onPress: () => void
  testID?: string
  /** A button at the end of the row */
  children?: React.ReactNode
}

/** The name of a journey above its line. It opens the journey. */
export const JourneyTitleRow: React.FC<Props> = ({ title, onPress, testID, children }) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  return (
    <View style={styles.row}>
      <View style={styles.titleArea}>
        {title ? (
          <CardPressable
            onPress={onPress}
            accessibilityLabel={title}
            accessibilityHint={t('common.cards.openJourneyHint')}
            testID={testID}
            style={styles.titleLink}
          >
            <Text style={styles.title} numberOfLines={1}>
              {title}
            </Text>
          </CardPressable>
        ) : null}
      </View>
      {children}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: 44,
      paddingLeft: theme.spacing.lg,
      paddingRight: theme.spacing.xs,
    },
    titleArea: {
      flex: 1,
    },
    titleLink: {
      minHeight: 44,
      justifyContent: 'center',
    },
    title: {
      ...theme.typography.largeBody,
      fontFamily: fontFamilies.medium,
      color: theme.colors.primaryText,
    },
  })
