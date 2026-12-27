import { REPORT_REASONS, type StepDetails } from '@base/shared-types'
import React, { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { ReportReason, useSafetyActions } from '../../hooks/feed/useSafetyActions'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { Button } from '../common/Button'
import { feedTestIds } from './feedTestIds'
import { getFirstName } from './personNames'
import { ReportReasonRow } from './ReportReasonRow'

interface ReportReasonsFormProps {
  step: StepDetails
  onReported: () => void
  onCancel: () => void
}

export const ReportReasonsForm: React.FC<ReportReasonsFormProps> = ({
  step,
  onReported,
  onCancel,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const { reportStep } = useSafetyActions()
  const [chosenReason, setChosenReason] = useState<ReportReason | null>(null)
  const [sendStatus, setSendStatus] = useState<'idle' | 'sending' | 'failed'>('idle')
  const isFormOpen = useRef(true)

  useEffect(() => {
    isFormOpen.current = true

    return () => {
      isFormOpen.current = false
    }
  }, [])

  const handleSendPress = async () => {
    if (!chosenReason) {
      return
    }

    setSendStatus('sending')
    const isReported = await reportStep(step.id, chosenReason)

    // The sheet can be closed while the report is on its way.
    if (!isFormOpen.current) {
      return
    }

    if (!isReported) {
      setSendStatus('failed')
      return
    }

    onReported()
  }

  return (
    <>
      <Text style={styles.message}>
        {t('feed.reportStep.message', { firstName: getFirstName(step.author) })}
      </Text>
      <View accessibilityRole="radiogroup" accessibilityLabel={t('feed.reportStep.title')}>
        {REPORT_REASONS.map((reason) => (
          <ReportReasonRow
            key={reason}
            reason={reason}
            isChosen={reason === chosenReason}
            onPress={setChosenReason}
          />
        ))}
      </View>
      <View style={styles.buttons}>
        {/* Android and the web draw the toast behind this sheet, so the failure shows here too. */}
        {sendStatus === 'failed' && (
          <Text aria-live="polite" style={styles.failure}>
            {t('feed.toasts.reportFailed')}
          </Text>
        )}
        <Button
          testID={feedTestIds.reportStep.sendButton}
          title={t('feed.reportStep.send')}
          size="large"
          fullWidth
          disabled={!chosenReason}
          loading={sendStatus === 'sending'}
          onPress={handleSendPress}
        />
        <Button
          testID={feedTestIds.reportStep.cancelButton}
          title={t('feed.reportStep.cancel')}
          variant="ghost"
          size="large"
          fullWidth
          onPress={onCancel}
        />
      </View>
    </>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    message: {
      ...theme.typography.body,
      paddingHorizontal: theme.spacing.lg,
      paddingBottom: theme.spacing.sm,
      color: theme.colors.secondaryText,
    },
    buttons: {
      gap: theme.spacing.xs,
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.md,
    },
    failure: {
      ...theme.typography.body,
      paddingBottom: theme.spacing.sm,
      textAlign: 'center',
      color: theme.colors.primaryText,
    },
  })
