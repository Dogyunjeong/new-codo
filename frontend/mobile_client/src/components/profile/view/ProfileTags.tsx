import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { Pill } from '../../common/Pill'
import { useInterestLabel } from '../useInterestLabel'
import { profileViewTestIds } from './profileViewTestIds'

interface ProfileTagsProps {
  interests: string[]
}

export const ProfileTags: React.FC<ProfileTagsProps> = ({ interests }) => {
  const getInterestLabel = useInterestLabel()
  const styles = useThemedStyles(createStyles)

  if (interests.length === 0) {
    return null
  }

  return (
    <View style={styles.tags} testID={profileViewTestIds.tags}>
      {interests.map((interest) => (
        <Pill key={interest} label={getInterestLabel(interest)} />
      ))}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    tags: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.sm,
    },
  })
