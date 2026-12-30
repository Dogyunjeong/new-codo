import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { Avatar, AvatarSize } from '../common/Avatar'
import { ShortenedText } from '../common/ShortenedText'

interface AvatarWithNameProps {
  name: string
  /** The grey line under the name, such as "@emmachen" or "Healing • 4h ago" */
  detail: string
  avatarUrl?: string
  avatarSize?: AvatarSize
}

/** A person's picture, name and one detail. Place it in a row, which sets the space between. */
export const AvatarWithName: React.FC<AvatarWithNameProps> = ({
  name,
  detail,
  avatarUrl,
  avatarSize = 'large',
}) => {
  const styles = useThemedStyles(createStyles)

  return (
    <>
      <Avatar size={avatarSize} src={avatarUrl} name={name} />
      <View style={styles.texts}>
        <ShortenedText style={styles.name} maxLines={1}>
          {name}
        </ShortenedText>
        <ShortenedText style={styles.detail} maxLines={1}>
          {detail}
        </ShortenedText>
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
