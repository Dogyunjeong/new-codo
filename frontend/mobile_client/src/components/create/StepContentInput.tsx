import React from 'react'
import { Platform, StyleSheet, Text, TextInput, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { createTestIds } from './createTestIds'
import { STEP_CONTENT_MAX_LENGTH } from './newStepTypes'
import type { Theme } from '../../constants/theme'

interface StepContentInputProps {
  content: string
  onChangeContent: (content: string) => void
  /** What the text answers; read out as the name of the field */
  question: string
  isDisabled: boolean
}

export const StepContentInput: React.FC<StepContentInputProps> = ({
  content,
  onChangeContent,
  question,
  isDisabled,
}) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)

  const textInput = (
    <TextInput
      testID={createTestIds.contentInput}
      value={content}
      onChangeText={onChangeContent}
      maxLength={STEP_CONTENT_MAX_LENGTH}
      multiline
      scrollEnabled={false}
      editable={!isDisabled}
      placeholder={t('create.openLine.contentPlaceholder')}
      placeholderTextColor={theme.colors.secondaryText}
      cursorColor={theme.colors.primary}
      selectionColor={theme.colors.primary}
      keyboardAppearance={theme.colorScheme}
      accessibilityLabel={question}
      style={[styles.input, Platform.OS === 'web' && styles.browserInput]}
    />
  )

  // A browser's text area does not grow with its text, so an invisible copy of the text sets the
  // height there.
  if (Platform.OS === 'web') {
    return (
      <View>
        <Text aria-hidden style={[styles.input, styles.invisible]}>{`${content}\n`}</Text>
        {textInput}
      </View>
    )
  }

  return textInput
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    input: {
      ...theme.typography.largeBody,
      minHeight: 120,
      paddingTop: 2,
      paddingBottom: theme.spacing.lg,
      paddingHorizontal: 0,
      textAlignVertical: 'top',
      color: theme.colors.primaryText,
      // The cursor shows the focus; browsers would add a frame around the whole area.
      outlineStyle: 'solid',
      outlineWidth: 0,
    },
    browserInput: {
      ...StyleSheet.absoluteFillObject,
      height: '100%',
    },
    invisible: {
      opacity: 0,
    },
  })
