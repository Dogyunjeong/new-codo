import type { StepInspiration } from '@base/shared-types'
import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { getCardColors } from '../cards/cardColors'
import { StepInspiredBy } from '../cards/StepInspiredBy'
import { IconButton } from '../common/IconButton'
import { createTestIds } from './createTestIds'
import { GreyRowButton } from './GreyRowButton'
import { StepQuestion } from './StepQuestion'

interface InspirationSectionProps {
  inspiration: StepInspiration | null
  onAdd: () => void
  onRemove: () => void
  isDisabled: boolean
}

export const InspirationSection: React.FC<InspirationSectionProps> = ({
  inspiration,
  onAdd,
  onRemove,
  isDisabled,
}) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)

  return (
    <StepQuestion question={t('create.inspiration.question')}>
      {inspiration && (
        <View testID={createTestIds.inspirationQuote} style={styles.quote}>
          <View style={styles.quotedStep}>
            <StepInspiredBy inspiredBy={inspiration} />
          </View>
          <IconButton
            testID={createTestIds.removeInspirationButton}
            iconName="xmark"
            accessibilityLabel={t('create.inspiration.remove')}
            disabled={isDisabled}
            onPress={onRemove}
          />
        </View>
      )}
      {!inspiration && (
        <GreyRowButton
          testID={createTestIds.addInspirationButton}
          onPress={onAdd}
          isDisabled={isDisabled}
          accessibilityLabel={t('create.inspiration.add')}
        >
          <FontAwesome6 name="plus" size={16} color={theme.colors.primaryText} solid />
          <Text style={styles.addText}>{t('create.inspiration.add')}</Text>
        </GreyRowButton>
      )}
    </StepQuestion>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    addText: {
      ...theme.typography.body,
      flex: 1,
      color: theme.colors.secondaryText,
    },
    // The same background as the quote, so the remove button looks part of it.
    quote: {
      flexDirection: 'row',
      alignItems: 'center',
      borderRadius: theme.borderRadius.sm,
      backgroundColor: getCardColors(theme).inset,
    },
    quotedStep: {
      flex: 1,
      minWidth: 0,
    },
  })
