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
  /** Stands beside the detail, or under it where the line is full */
  detailMark?: React.ReactNode
  avatarUrl?: string
  avatarSize?: AvatarSize
}

/** A person's picture, name and one detail. Place it in a row, which sets the space between. */
export const AvatarWithName: React.FC<AvatarWithNameProps> = ({
  name,
  detail,
  detailMark,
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
        <View style={styles.detailLine}>
          <ShortenedText style={styles.detail} maxLines={1}>
            {detail}
          </ShortenedText>
          {detailMark}
        </View>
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
    detailLine: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      columnGap: theme.spacing.sm,
    },
    detail: {
      ...theme.typography.caption,
      flexShrink: 1,
      color: theme.colors.secondaryText,
    },
  })
