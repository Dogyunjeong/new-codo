import React from 'react'
import { useTranslation } from 'react-i18next'
import { Platform, StyleSheet, Text, TextInput, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { createTestIds } from './createTestIds'
import { STEP_CONTENT_MAX_LENGTH } from './newStepTypes'

interface StepContentInputProps {
  content: string
  onChangeContent: (content: string) => void
  /** Leaves room for photos and a link: only as tall as the text. */
  isCompact: boolean
  isDisabled: boolean
}

/** Grows with its text; the form around it scrolls. */
export const StepContentInput: React.FC<StepContentInputProps> = ({
  content,
  onChangeContent,
  isCompact,
  isDisabled,
}) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)
  const sizeStyles = [styles.input, isCompact && styles.compactInput]

  const textInput = (
    <TextInput
      testID={createTestIds.contentInput}
      value={content}
      onChangeText={onChangeContent}
      maxLength={STEP_CONTENT_MAX_LENGTH}
      multiline
      scrollEnabled={false}
      editable={!isDisabled}
      placeholder={t('create.content.placeholder')}
      placeholderTextColor={theme.colors.secondaryText}
      keyboardAppearance={theme.colorScheme}
      accessibilityLabel={t('create.content.label')}
      style={[sizeStyles, Platform.OS === 'web' && styles.browserInput]}
    />
  )

  // A browser's text area keeps its height, unlike a phone's. Here it covers an
  // invisible copy of the text, which gives it the right height.
  if (Platform.OS === 'web') {
    return (
      <View>
        <Text aria-hidden style={[sizeStyles, styles.invisible]}>
          {`${content}\n`}
        </Text>
        {textInput}
      </View>
    )
  }

  return textInput
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    input: {
      ...theme.typography.body,
      fontSize: 16,
      lineHeight: 24,
      minHeight: 208,
      paddingTop: theme.spacing.xxl,
      paddingBottom: theme.spacing.sm,
      paddingHorizontal: theme.spacing.xxxl,
      textAlignVertical: 'top',
      color: theme.colors.primaryText,
      // The cursor shows the focus; browsers would add a frame around the whole area.
      outlineStyle: 'solid',
      outlineWidth: 0,
    },
    compactInput: {
      minHeight: 104,
      paddingTop: theme.spacing.lg,
    },
    browserInput: {
      ...StyleSheet.absoluteFillObject,
      height: '100%',
    },
    invisible: {
      opacity: 0,
    },
  })
