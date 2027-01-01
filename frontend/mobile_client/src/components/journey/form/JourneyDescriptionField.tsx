import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import {
  JOURNEY_DESCRIPTION_ANNOUNCED_LENGTH,
  JOURNEY_DESCRIPTION_MAX_LENGTH,
} from '../../../hooks/journey/form/journeyFormLimits'
import { useIosAnnouncement } from '../../../hooks/useIosAnnouncement'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { TextField } from '../../common/TextField'
import { journeyTestIds } from '../journeyTestIds'

const TYPING_PAUSE_MS = 1000

interface JourneyDescriptionFieldProps {
  value: string
  onChangeText: (description: string) => void
  isTooLong: boolean
  isLocked: boolean
}

/**
 * Has its own label line, because TextField puts its counter below the field
 * and cuts the text at the limit. Here the counter is beside the label and text
 * over the limit stays, so nothing that was pasted is lost.
 */
export const JourneyDescriptionField: React.FC<JourneyDescriptionFieldProps> = ({
  value,
  onChangeText,
  isTooLong,
  isLocked,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const label = t('journey.form.description.label')
  const characterCountLabel = t('common.characterCount', {
    used: value.length,
    maxLength: JOURNEY_DESCRIPTION_MAX_LENGTH,
  })
  const isCountAnnounced = value.length >= JOURNEY_DESCRIPTION_ANNOUNCED_LENGTH
  useIosAnnouncement(isCountAnnounced ? characterCountLabel : null, TYPING_PAUSE_MS)

  return (
    <View>
      <View style={styles.labelLine}>
        <Text style={styles.label}>{label}</Text>
        <Text
          aria-live={isCountAnnounced ? 'polite' : 'off'}
          accessibilityLabel={characterCountLabel}
          style={[styles.characterCount, isTooLong && styles.exceededCharacterCount]}
        >
          {`${value.length}/${JOURNEY_DESCRIPTION_MAX_LENGTH}`}
        </Text>
      </View>
      <TextField
        testID={journeyTestIds.form.descriptionInput}
        accessibilityLabel={label}
        placeholder={t('journey.form.description.placeholder')}
        value={value}
        onChangeText={onChangeText}
        multiline
        readOnly={isLocked}
        errorMessage={
          isTooLong
            ? t('journey.form.description.tooLong', { maxLength: JOURNEY_DESCRIPTION_MAX_LENGTH })
            : undefined
        }
        style={styles.input}
      />
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    labelLine: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: theme.spacing.sm,
    },
    label: {
      ...theme.typography.button,
      color: theme.colors.primaryText,
    },
    characterCount: {
      ...theme.typography.caption,
      lineHeight: 20,
      color: theme.colors.secondaryText,
    },
    exceededCharacterCount: {
      color: theme.colors.danger,
    },
    // Four lines of 22 and the padding above and below them
    input: {
      minHeight: 112,
    },
  })
