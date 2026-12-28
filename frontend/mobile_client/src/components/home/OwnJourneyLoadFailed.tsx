import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { Button } from '../common/Button'
import { homeTestIds } from './homeTestIds'

interface Props {
  onTryAgainPress: () => void
}

/** Small, because the feed below may have loaded well */
export const OwnJourneyLoadFailed: React.FC<Props> = ({ onTryAgainPress }) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  return (
    <View style={styles.row}>
      <Text style={styles.message}>{t('home.ownJourney.loadFailed')}</Text>
      <Button
        title={t('common.actions.tryAgain')}
        variant="outline"
        onPress={onTryAgainPress}
        testID={homeTestIds.ownJourney.tryAgainButton}
      />
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.lg,
    },
    message: {
      ...theme.typography.body,
      flex: 1,
      color: theme.colors.secondaryText,
    },
  })
