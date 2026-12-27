import { useState } from 'react'
import { JOURNEY_DESCRIPTION_MAX_LENGTH, JOURNEY_TITLE_MAX_LENGTH } from './journeyFormLimits'
import { hasChangedJourneyFields, JourneyFormValues } from './journeyFormValues'

export type JourneyTitleError = 'missing' | 'tooLong'

const isBlank = (text: string) => text.trim() === ''

const getTitleError = (title: string, isTitleLeftBlank: boolean): JourneyTitleError | undefined => {
  if (title.length > JOURNEY_TITLE_MAX_LENGTH) {
    return 'tooLong'
  }

  if (isTitleLeftBlank) {
    return 'missing'
  }

  return undefined
}

/** What the person typed and chose, and what is wrong with it. */
export const useJourneyFormFields = (initialValues: JourneyFormValues) => {
  const [values, setValues] = useState(initialValues)
  const [isTitleLeftBlank, setIsTitleLeftBlank] = useState(false)

  const changeValues = (changedValues: Partial<JourneyFormValues>) =>
    setValues((previousValues) => ({ ...previousValues, ...changedValues }))

  const changeTitle = (title: string) => {
    changeValues({ title })

    if (!isBlank(title)) {
      setIsTitleLeftBlank(false)
    }
  }

  const titleError = getTitleError(values.title, isTitleLeftBlank)
  const isDescriptionTooLong = values.description.length > JOURNEY_DESCRIPTION_MAX_LENGTH
  const hasUnsavedChanges = hasChangedJourneyFields(initialValues, values)
  const isReadyToSave =
    hasUnsavedChanges &&
    !isBlank(values.title) &&
    values.category !== undefined &&
    titleError === undefined &&
    !isDescriptionTooLong

  return {
    values,
    titleError,
    isDescriptionTooLong,
    hasUnsavedChanges,
    isReadyToSave,
    changeTitle,
    checkTitleOnBlur: () => setIsTitleLeftBlank(isBlank(values.title)),
    changeDescription: (description: string) => changeValues({ description }),
    changeCategory: (category: JourneyFormValues['category']) => changeValues({ category }),
    changeIsPrivate: (isPrivate: boolean) => changeValues({ isPrivate }),
  }
}

export type JourneyFormFieldsState = ReturnType<typeof useJourneyFormFields>
