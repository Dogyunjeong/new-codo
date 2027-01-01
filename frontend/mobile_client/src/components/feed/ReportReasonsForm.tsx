import { REPORT_REASONS, type ReportReason, type StepDetails } from '@base/shared-types'
import React, { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useSafetyActions } from '../../hooks/feed/useSafetyActions'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { Button } from '../common/Button'
import { getFirstName } from '../people/personNames'
import { feedTestIds } from './feedTestIds'
import { ReportReasonRow } from './ReportReasonRow'

interface ReportReasonsFormProps {
  step: StepDetails
  /** False while the sheet fades out with this form still in it */
  isSheetOpen: boolean
  onReported: () => void
  onCancel: () => void
}

export const ReportReasonsForm: React.FC<ReportReasonsFormProps> = ({
  step,
  isSheetOpen,
  onReported,
  onCancel,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const { reportStep } = useSafetyActions()
  const [chosenReason, setChosenReason] = useState<ReportReason | null>(null)
  const [sendStatus, setSendStatus] = useState<'idle' | 'sending' | 'failed'>('idle')
  const isSendingRef = useRef(false)
  const isFormOpen = useRef(isSheetOpen)

  useEffect(() => {
    isFormOpen.current = isSheetOpen

    return () => {
      isFormOpen.current = false
    }
  }, [isSheetOpen])

  const handleSendPress = async () => {
    // The ref also stops a second press that comes before the button is disabled.
    if (!chosenReason || isSendingRef.current) {
      return
    }

    isSendingRef.current = true
    setSendStatus('sending')
    const isReported = await reportStep(step.id, chosenReason)
    isSendingRef.current = false

    // The sheet can be closed while the report is on its way, and even show another step's menu.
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
