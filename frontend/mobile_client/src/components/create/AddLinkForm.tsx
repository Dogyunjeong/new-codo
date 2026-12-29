import React, { Ref, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, TextInput, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { parseLinkUrl } from '../../hooks/create/linkUrl'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { Button } from '../common/Button'
import { createDialogButtonRowStyles } from '../common/dialogButtonRowStyles'
import { useDialogButtonStyle } from '../common/useDialogButtonStyle'
import { TextField } from '../common/TextField'
import { createTestIds } from './createTestIds'

interface AddLinkFormProps {
  initialLinkUrl: string | null
  inputRef: Ref<TextInput>
  onConfirm: (linkUrl: string) => void
  onCancel: () => void
}

export const AddLinkForm: React.FC<AddLinkFormProps> = ({
  initialLinkUrl,
  inputRef,
  onConfirm,
  onCancel,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const buttonRowStyles = useThemedStyles(createDialogButtonRowStyles)
  const buttonStyle = useDialogButtonStyle()
  const [typedText, setTypedText] = useState(initialLinkUrl ?? '')
  // The hint turns into an error only after Return or leaving the field, not while typing.
  const [isTypingFinished, setIsTypingFinished] = useState(false)
  const linkUrl = parseLinkUrl(typedText)
  const isErrorShown = isTypingFinished && typedText.trim() !== '' && !linkUrl

  const handleConfirm = () => {
    setIsTypingFinished(true)

    if (!linkUrl) {
      return
    }

    onConfirm(linkUrl)
  }

  return (
    <>
      <TextField
        ref={inputRef}
        testID={createTestIds.linkInput}
        label={t('create.link.field')}
        placeholder={t('create.link.placeholder')}
        value={typedText}
        onChangeText={setTypedText}
        onBlur={() => setIsTypingFinished(true)}
        onSubmitEditing={handleConfirm}
        submitBehavior="submit"
        // Always there, so the buttons do not move away under a press when it turns into the error.
        helperText={t('create.link.invalid')}
        errorMessage={isErrorShown ? t('create.link.invalid') : undefined}
        keyboardType="url"
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="done"
        containerStyle={styles.field}
      />
      <View style={buttonRowStyles.row}>
        <Button
          testID={createTestIds.linkCancelButton}
          title={t('common.actions.cancel')}
          variant="outline"
          onPress={onCancel}
          style={buttonStyle}
        />
        <Button
          testID={createTestIds.linkConfirmButton}
          title={t('create.link.confirm')}
          disabled={!linkUrl}
          onPress={handleConfirm}
          style={buttonStyle}
        />
      </View>
    </>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    field: {
      marginTop: theme.spacing.lg,
    },
  })
