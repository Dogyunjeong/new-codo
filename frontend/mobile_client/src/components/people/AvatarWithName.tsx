import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useTextGrowth } from '../../hooks/useTextGrowth'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { Avatar, AvatarSize } from '../common/Avatar'
import { getMaxLines } from '../common/getMaxLines'

interface AvatarWithNameProps {
  name: string
  /** The grey line under the name, such as "@emmachen" or "Healing • 4h ago" */
  detail: string
  avatarUrl?: string
  avatarSize?: AvatarSize
  /** Long texts go on over more lines instead of being cut off after one. */
  isFullTextShown?: boolean
}

/** A person's picture, name and one detail. Place it in a row, which sets the space between. */
export const AvatarWithName: React.FC<AvatarWithNameProps> = ({
  name,
  detail,
  avatarUrl,
  avatarSize = 'large',
  isFullTextShown = false,
}) => {
  const styles = useThemedStyles(createStyles)
  const textGrowth = useTextGrowth()
  const numberOfLines = isFullTextShown ? undefined : getMaxLines(1, textGrowth)

  return (
    <>
      <Avatar size={avatarSize} src={avatarUrl} name={name} />
      <View style={styles.texts}>
        <Text style={styles.name} numberOfLines={numberOfLines}>
          {name}
        </Text>
        <Text style={styles.detail} numberOfLines={numberOfLines}>
          {detail}
        </Text>
      </View>
    </>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    texts: {
      flex: 1,
    },
    name: {
      ...theme.typography.body,
      color: theme.colors.primaryText,
    },
    detail: {
      ...theme.typography.caption,
      color: theme.colors.secondaryText,
    },
  })
