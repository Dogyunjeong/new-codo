import type { StepOnLine } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { getLinePosition, LineRow } from '../../line'
import { getFirstName } from '../personNames'
import { stepDetailTestIds } from './stepDetailTestIds'

interface WhereAuthorIsNowRowProps {
  step: StepOnLine
}

/** The end of someone else's journey so far. Its line stays open, because more can follow. */
export const WhereAuthorIsNowRow: React.FC<WhereAuthorIsNowRowProps> = ({ step }) => {
  const styles = useThemedStyles(createStyles)
  const { t } = useTranslation()

  return (
    <LineRow
      position={getLinePosition(step.moment)}
      enters="open"
      leaves="open"
      contentStyle={styles.row}
      testID={stepDetailTestIds.whereAuthorIsNow}
    >
      <Text style={styles.text}>
        {t('step.whereAuthorIsNow', { name: getFirstName(step.author) })}
      </Text>
    </LineRow>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      paddingTop: theme.spacing.md,
      paddingBottom: theme.spacing.xxxl,
    },
    text: {
      ...theme.typography.body,
      color: theme.colors.primaryText,
    },
  })
