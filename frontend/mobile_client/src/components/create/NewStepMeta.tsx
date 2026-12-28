import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { getStepMetaParts } from '../step-line/stepMeta'
import { getHappenedAtLabel } from './happenedAtLabel'
import { NewStepAudience } from './NewStepAudience'
import type { NewStepFormValues } from './newStepTypes'
import type { Theme } from '../../constants/theme'

interface NewStepMetaProps {
  values: Pick<NewStepFormValues, 'moment' | 'isMilestone' | 'happenedAt' | 'isPrivate'>
  isPrivateJourney: boolean
  isDisabled: boolean
  onChooseAudience: () => void
}

/** "Today • Down Moment • Everyone": how the step will be marked on the line. */
export const NewStepMeta: React.FC<NewStepMetaProps> = ({
  values,
  isPrivateJourney,
  isDisabled,
  onChooseAudience,
}) => {
  const { t, i18n } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const { moment, isMilestone, happenedAt, isPrivate } = values
  const happenedAtLabel = getHappenedAtLabel({
    happenedAt,
    todayLabel: t('stepDate.today'),
    language: i18n.language,
  })
  const metaText = [happenedAtLabel, ...getStepMetaParts({ moment, isMilestone }, t)].join(' • ')

  return (
    <View style={styles.meta}>
      <Text style={styles.metaText}>{`${metaText} •`}</Text>
      <NewStepAudience
        isPrivate={isPrivate}
        isPrivateJourney={isPrivateJourney}
        isDisabled={isDisabled}
        onPress={onChooseAudience}
      />
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    meta: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      minHeight: 24,
      columnGap: 4,
      marginRight: -8,
    },
    metaText: {
      ...theme.typography.caption,
      color: theme.colors.secondaryText,
    },
  })
