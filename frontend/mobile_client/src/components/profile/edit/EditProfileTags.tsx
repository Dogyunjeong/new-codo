import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { MAX_INTEREST_LENGTH, MAX_INTERESTS } from '../../../hooks/profile/editProfileValues'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { Button } from '../../common/Button'
import { TextField } from '../../common/TextField'
import { useInterestLabel } from '../useInterestLabel'
import { EditProfileTag } from './EditProfileTag'
import { editProfileTestIds } from './editProfileTestIds'
import { FieldLabelWithCount } from './FieldLabelWithCount'

interface EditProfileTagsProps {
  interests: string[]
  interestDraft: string
  isLocked: boolean
  onChangeInterestDraft: (interestDraft: string) => void
  onAddInterest: () => void
  onRemoveInterest: (interest: string) => void
}

export const EditProfileTags: React.FC<EditProfileTagsProps> = ({
  interests,
  interestDraft,
  isLocked,
  onChangeInterestDraft,
  onAddInterest,
  onRemoveInterest,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const getInterestLabel = useInterestLabel()

  const isFull = interests.length >= MAX_INTERESTS

  return (
    <View>
      <FieldLabelWithCount
        label={t('profile.edit.tags.label')}
        used={interests.length}
        max={MAX_INTERESTS}
        countLabel={t('profile.edit.tags.count', {
          used: interests.length,
          maxCount: MAX_INTERESTS,
        })}
      />
      {interests.length > 0 && (
        <View style={styles.tags}>
          {interests.map((interest) => (
            <EditProfileTag
              key={interest}
              interest={interest}
              label={getInterestLabel(interest)}
              isLocked={isLocked}
              onRemove={() => onRemoveInterest(interest)}
            />
          ))}
        </View>
      )}
      <View style={styles.addLine}>
        <TextField
          testID={editProfileTestIds.tagInput}
          accessibilityLabel={t('profile.edit.tags.placeholder')}
          placeholder={t('profile.edit.tags.placeholder')}
          helperText={isFull ? t('profile.edit.tags.full') : undefined}
          value={interestDraft}
          onChangeText={onChangeInterestDraft}
          onSubmitEditing={onAddInterest}
          // Keeps the keyboard open to add the next one.
          blurOnSubmit={false}
          returnKeyType="done"
          maxLength={MAX_INTEREST_LENGTH}
          editable={!isFull && !isLocked}
          containerStyle={styles.input}
        />
        <Button
          testID={editProfileTestIds.addTagButton}
          title={t('profile.edit.tags.add')}
          accessibilityLabel={t('profile.edit.tags.addLabel')}
          variant="outline"
          size="large"
          disabled={isFull || isLocked}
          onPress={onAddInterest}
          style={styles.addButton}
        />
      </View>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    // The tags' touch areas already leave space above and below the pills.
    tags: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      marginBottom: theme.spacing.md,
    },
    addLine: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: theme.spacing.sm,
    },
    input: {
      flex: 1,
    },
    addButton: {
      paddingHorizontal: theme.spacing.lg,
    },
  })
