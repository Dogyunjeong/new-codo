import React, { Ref, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, TextInput, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { parseLinkUrl } from '../../hooks/create/linkUrl'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { Button } from '../common/Button'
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
      <View style={styles.buttons}>
        <Button
          testID={createTestIds.linkCancelButton}
          title={t('common.actions.cancel')}
          variant="outline"
          onPress={onCancel}
          style={styles.button}
        />
        <Button
          testID={createTestIds.linkConfirmButton}
          title={t('create.link.confirm')}
          disabled={!linkUrl}
          onPress={handleConfirm}
          style={styles.button}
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
    // Long labels move the second button to its own line.
    buttons: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.md,
      marginTop: theme.spacing.xxl,
    },
    button: {
      flexGrow: 1,
      flexBasis: 110,
    },
  })
