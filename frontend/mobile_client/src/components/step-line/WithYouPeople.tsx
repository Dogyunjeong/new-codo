import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { getNamedPeople } from './peopleNames'
import { StackedAvatars } from './StackedAvatars'
import type { StepPerson } from './stepPerson'
import { getWithYouTextOnOtherStep, getWithYouTextOnYourStep } from './withYouText'

interface WithYouPeopleProps {
  /** Some of them are enough, or none when only their number is known. */
  people: StepPerson[]
  /** Everyone who is with the author, which every reader may know. */
  totalCount?: number
  authorName: string
  isOwnStep?: boolean
}

/** Who is with the author of a step: faces, and "Priya and 86 others are with Emma". */
export const WithYouPeople: React.FC<WithYouPeopleProps> = ({
  people,
  totalCount,
  authorName,
  isOwnStep = false,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const text = isOwnStep
    ? getWithYouTextOnYourStep({ people, totalCount }, t)
    : getWithYouTextOnOtherStep({ people, totalCount, authorName }, t)

  if (!text) {
    return null
  }

  return (
    <View style={styles.people}>
      <StackedAvatars people={getNamedPeople(people).filter(({ isMe }) => !(isOwnStep && isMe))} />
      <Text style={styles.text}>{text}</Text>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    people: {
      minHeight: 32,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    text: {
      ...theme.typography.caption,
      flexShrink: 1,
      color: theme.colors.primaryText,
    },
  })
