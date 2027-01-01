import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { MAX_BIO_LENGTH } from '../../../hooks/profile/editProfileValues'
import { TextField } from '../../common/TextField'
import { editProfileTestIds } from './editProfileTestIds'
import { FieldLabelWithCount } from './FieldLabelWithCount'

interface EditProfileBioProps {
  bio: string
  excessLength: number
  isLocked: boolean
  onChangeBio: (bio: string) => void
}

/** Accepts more than the limit, so nothing pasted is cut off; Save waits until it fits. */
export const EditProfileBio: React.FC<EditProfileBioProps> = ({
  bio,
  excessLength,
  isLocked,
  onChangeBio,
}) => {
  const { t } = useTranslation()

  return (
    <View>
      <FieldLabelWithCount
        label={t('profile.edit.bio.label')}
        used={bio.length}
        max={MAX_BIO_LENGTH}
        countLabel={t('common.characterCount', { used: bio.length, maxLength: MAX_BIO_LENGTH })}
      />
      <TextField
        testID={editProfileTestIds.bioInput}
        accessibilityLabel={t('profile.edit.bio.label')}
        value={bio}
        onChangeText={onChangeBio}
        errorMessage={
          excessLength > 0 ? t('profile.edit.bio.tooLong', { count: excessLength }) : undefined
        }
        editable={!isLocked}
        multiline
        style={styles.input}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  // Four lines; on phones the field then grows with its text.
  input: {
    minHeight: 112,
  },
})
