import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { Button } from '../../common/Button'
import { profileViewTestIds } from './profileViewTestIds'

interface AddBioButtonProps {
  onPress: () => void
}

export const AddBioButton: React.FC<AddBioButtonProps> = ({ onPress }) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  return (
    <Button
      title={t('profile.view.buttons.addBio')}
      iconName="plus"
      variant="ghost"
      onPress={onPress}
      style={styles.button}
      testID={profileViewTestIds.addBioButton}
    />
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    button: {
      alignSelf: 'flex-start',
      marginLeft: -theme.spacing.sm,
      paddingHorizontal: theme.spacing.sm,
    },
  })
