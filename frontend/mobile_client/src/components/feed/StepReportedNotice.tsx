import type { AuthorDetails } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { Button } from '../common/Button'
import { getFirstName, getPersonName } from '../people/personNames'
import { feedTestIds } from './feedTestIds'

interface StepReportedNoticeProps {
  author: AuthorDetails
  onDonePress: () => void
  onBlockPress: () => void
}

export const StepReportedNotice: React.FC<StepReportedNoticeProps> = ({
  author,
  onDonePress,
  onBlockPress,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  return (
    <View style={styles.notice}>
      <Text style={styles.message}>
        {t('feed.reportStep.reported.message', { firstName: getFirstName(author) })}
      </Text>
      <Button
        testID={feedTestIds.reportStep.doneButton}
        title={t('feed.reportStep.reported.done')}
        size="large"
        fullWidth
        onPress={onDonePress}
      />
      <Button
        testID={feedTestIds.reportStep.blockButton}
        title={t('feed.reportStep.reported.block', { name: getPersonName(author) })}
        variant="ghost"
        size="large"
        fullWidth
        onPress={onBlockPress}
      />
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    notice: {
      gap: theme.spacing.xs,
      paddingHorizontal: theme.spacing.lg,
    },
    message: {
      ...theme.typography.body,
      paddingBottom: theme.spacing.md,
      color: theme.colors.secondaryText,
    },
  })
