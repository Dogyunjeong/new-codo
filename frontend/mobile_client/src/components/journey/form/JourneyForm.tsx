import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Keyboard, ScrollView, StyleSheet } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Theme } from '../../../constants/theme'
import { JourneyFormValues } from '../../../hooks/journey/form/journeyFormValues'
import { useJourneyFormFields } from '../../../hooks/journey/form/useJourneyFormFields'
import { useJourneySave } from '../../../hooks/journey/form/useJourneySave'
import { useLeaveOnceSaved } from '../../../hooks/journey/form/useLeaveOnceSaved'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { useUnsavedChangesGuard } from '../../../hooks/useUnsavedChangesGuard'
import { ConfirmDialog } from '../../common/ConfirmDialog'
import { KeyboardArea } from '../../common/KeyboardArea'
import { JourneyFormFields } from './JourneyFormFields'
import { JourneyFormFrame } from './JourneyFormFrame'
import { JourneySaveFailedToast } from './JourneySaveFailedToast'
import { JourneySubmitButton } from './JourneySubmitButton'

interface JourneyFormProps {
  /** Also names the group of texts in `journey.form` */
  mode: 'create' | 'edit'
  /** The journey being edited */
  journeyId?: string
  initialValues: JourneyFormValues
  onClose: () => void
  onSaved: (journeyId: string) => void
}

export const JourneyForm: React.FC<JourneyFormProps> = ({
  mode,
  journeyId,
  initialValues,
  onClose,
  onSaved,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const insets = useSafeAreaInsets()
  // The form and the saver compare with the values from when the form opened.
  const [openedValues] = useState(initialValues)
  const fields = useJourneyFormFields(openedValues)
  const {
    saveJourney,
    undoSaves,
    hideSaveFailure,
    hasFailedSave,
    isSaveFailed,
    isJourneySaved,
    isFormLocked,
    savedJourneyId,
  } = useJourneySave(
    fields.values,
    journeyId === undefined ? undefined : { journeyId, values: openedValues }
  )
  const hasUnsavedChanges = fields.hasChangedValues || hasFailedSave
  const isReadyToSave = hasUnsavedChanges && fields.areValuesValid
  const { isDiscardQuestionVisible, keepEditing, discardChanges } = useUnsavedChangesGuard({
    hasUnsavedChanges: hasUnsavedChanges && !isJourneySaved,
    isSaving: isFormLocked && !isJourneySaved,
    onDiscard: undoSaves,
  })
  useLeaveOnceSaved(savedJourneyId, onSaved)

  const handleSubmit = () => {
    if (!isReadyToSave) {
      return
    }

    // The keyboard would cover the toast if the save fails.
    Keyboard.dismiss()
    saveJourney()
  }

  return (
    <JourneyFormFrame
      title={t(`journey.form.${mode}.screenTitle`)}
      onClose={onClose}
      submitButton={
        <JourneySubmitButton
          title={t(`journey.form.${mode}.${isFormLocked ? 'submitting' : 'submit'}`)}
          isDisabled={!isReadyToSave || isFormLocked}
          onPress={handleSubmit}
        />
      }
    >
      {/* iOS moves the scroll view itself, which also works in a modal that starts
          below the top of the screen. Android has no such setting. */}
      <KeyboardArea isOnlyForAndroid style={styles.keyboardArea}>
        <ScrollView
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
        >
          <JourneyFormFields fields={fields} isLocked={isFormLocked} />
        </ScrollView>
        {isSaveFailed && (
          <JourneySaveFailedToast
            message={t(`journey.form.${mode}.failed`)}
            isRetryDisabled={!isReadyToSave}
            onRetry={handleSubmit}
            onHidden={hideSaveFailure}
          />
        )}
      </KeyboardArea>
      <ConfirmDialog
        isVisible={isDiscardQuestionVisible}
        title={t(`journey.form.${mode}.discardTitle`)}
        message={t('journey.form.discard.message')}
        cancelLabel={t('journey.form.discard.keepEditing')}
        confirmLabel={t('journey.form.discard.confirm')}
        isDestructive
        onCancel={keepEditing}
        onConfirm={discardChanges}
      />
    </JourneyFormFrame>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    keyboardArea: {
      flex: 1,
    },
    content: {
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.xl,
    },
  })
