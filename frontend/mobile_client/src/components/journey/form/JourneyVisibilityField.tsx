import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { journeyTestIds } from '../journeyTestIds'
import { JourneyRadioGroup } from './JourneyRadioGroup'
import { JourneyVisibilityCardContent } from './JourneyVisibilityCardContent'

interface JourneyVisibilityFieldProps {
  isPrivate: boolean
  onChangeIsPrivate: (isPrivate: boolean) => void
  isLocked: boolean
}

const VISIBILITIES = [
  {
    value: 'public',
    iconName: 'earth-americas',
    testID: journeyTestIds.form.publicOption,
  },
  {
    value: 'private',
    iconName: 'lock',
    testID: journeyTestIds.form.privateOption,
  },
] as const

export const JourneyVisibilityField: React.FC<JourneyVisibilityFieldProps> = ({
  isPrivate,
  onChangeIsPrivate,
  isLocked,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  const options = VISIBILITIES.map(({ value, iconName, testID }) => {
    const name = t(`journey.form.visibility.${value}.name`)
    const explanation = t(`journey.form.visibility.${value}.explanation`)

    return {
      value,
      testID,
      accessibilityLabel: t('journey.form.visibility.optionLabel', { name, explanation }),
      content: (
        <JourneyVisibilityCardContent iconName={iconName} name={name} explanation={explanation} />
      ),
    }
  })

  return (
    <JourneyRadioGroup
      label={t('journey.form.visibility.label')}
      options={options}
      selectedValue={isPrivate ? 'private' : 'public'}
      onSelect={(visibility) => onChangeIsPrivate(visibility === 'private')}
      isLocked={isLocked}
      optionsStyle={styles.cards}
      optionStyle={styles.card}
      selectedOptionStyle={styles.selectedCard}
    />
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    cards: {
      flexDirection: 'row',
      gap: theme.spacing.md,
    },
    card: {
      flex: 1,
      alignItems: 'center',
      gap: theme.spacing.xs,
      paddingHorizontal: 7,
      paddingVertical: 15,
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: theme.borderRadius.lg,
      backgroundColor: theme.colors.surface,
    },
    // The thicker border takes its extra point from the padding, so nothing moves.
    selectedCard: {
      paddingHorizontal: 6,
      paddingVertical: 14,
      borderWidth: 2,
      borderColor: theme.colors.primary,
    },
  })
