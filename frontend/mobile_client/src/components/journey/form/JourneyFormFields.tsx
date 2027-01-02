import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { JOURNEY_TITLE_MAX_LENGTH } from '../../../hooks/journey/form/journeyFormLimits'
import { JourneyFormFieldsState } from '../../../hooks/journey/form/useJourneyFormFields'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { TextField } from '../../common/TextField'
import { journeyTestIds } from '../journeyTestIds'
import { JourneyCategoryField } from './JourneyCategoryField'
import { JourneyCommunityField } from './JourneyCommunityField'
import { JourneyCoverTip } from './JourneyCoverTip'
import { JourneyDescriptionField } from './JourneyDescriptionField'
import { JourneyVisibilityField } from './JourneyVisibilityField'

interface JourneyFormFieldsProps {
  fields: JourneyFormFieldsState
  /** While the journey is being saved */
  isLocked: boolean
}

export const JourneyFormFields: React.FC<JourneyFormFieldsProps> = ({ fields, isLocked }) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const { values, titleError } = fields

  return (
    <View style={styles.fields}>
      {/* `readOnly` locks the field without the grey look of `editable={false}`. */}
      <TextField
        testID={journeyTestIds.form.titleInput}
        label={t('journey.form.title.label')}
        placeholder={t('journey.form.title.placeholder')}
        value={values.title}
        onChangeText={fields.changeTitle}
        onBlur={fields.checkTitleOnBlur}
        readOnly={isLocked}
        errorMessage={
          titleError &&
          t(`journey.form.title.errors.${titleError}`, { maxLength: JOURNEY_TITLE_MAX_LENGTH })
        }
      />
      <JourneyDescriptionField
        value={values.description}
        onChangeText={fields.changeDescription}
        isTooLong={fields.isDescriptionTooLong}
        isLocked={isLocked}
      />
      <JourneyCategoryField
        selectedCategory={values.category}
        onSelectCategory={fields.changeCategory}
        isLocked={isLocked}
      />
      <JourneyCommunityField
        selectedCommunity={values.community}
        onSelectCommunity={fields.changeCommunity}
        isLocked={isLocked}
      />
      <JourneyVisibilityField
        isPrivate={values.isPrivate}
        onChangeIsPrivate={fields.changeIsPrivate}
        isLocked={isLocked}
      />
      <JourneyCoverTip />
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    fields: {
      gap: theme.spacing.xxl,
    },
  })
