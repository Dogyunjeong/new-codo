import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { View } from 'react-native'
import { getRadioGroupKeyboard } from '../../hooks/radioGroupKeyboard'
import { StepVisibilityOption } from './StepVisibilityOption'
import { stepVisibilityTestIds } from './stepVisibilityTestIds'

interface StepVisibilityOptionsProps {
  isPrivate: boolean
  /** Called for a press, Enter or Space, also on the option that was chosen before */
  onChoose: (isPrivate: boolean) => void
}

const AUDIENCES = [
  {
    audience: 'everyone',
    iconName: 'earth-americas',
    testID: stepVisibilityTestIds.everyoneOption,
  },
  {
    audience: 'onlyYou',
    iconName: 'lock',
    testID: stepVisibilityTestIds.onlyYouOption,
  },
] as const

type Audience = (typeof AUDIENCES)[number]['audience']

/** Both audiences. Arrow keys only move the shown selection, because a choice can be saved at once. */
export const StepVisibilityOptions: React.FC<StepVisibilityOptionsProps> = ({
  isPrivate,
  onChoose,
}) => {
  const { t } = useTranslation()
  // Forgotten when the sheet closes, because the sheet then removes its children.
  const [movedToAudience, setMovedToAudience] = useState<Audience | null>(null)
  const chosenAudience: Audience = isPrivate ? 'onlyYou' : 'everyone'
  const shownAudience = movedToAudience ?? chosenAudience

  const handleChoose = (audience: Audience) => onChoose(audience === 'onlyYou')

  const { groupProps, getOptionProps } = getRadioGroupKeyboard({
    values: AUDIENCES.map(({ audience }) => audience),
    selectedValue: shownAudience,
    onSelect: handleChoose,
    onArrowMove: setMovedToAudience,
    isLocked: false,
  })

  return (
    <View
      {...groupProps}
      accessibilityRole="radiogroup"
      accessibilityLabel={t('stepVisibility.question')}
    >
      {AUDIENCES.map(({ audience, iconName, testID }) => (
        <StepVisibilityOption
          key={audience}
          {...getOptionProps(audience)}
          testID={testID}
          iconName={iconName}
          name={t(`stepVisibility.options.${audience}.name`)}
          explanation={t(`stepVisibility.options.${audience}.explanation`)}
          isSelected={audience === shownAudience}
          onPress={() => handleChoose(audience)}
        />
      ))}
    </View>
  )
}
