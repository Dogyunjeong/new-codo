import type { StepDetails } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StepQuote } from './StepQuote'

interface StepInspiredByProps {
  inspiredBy: NonNullable<StepDetails['inspiredBy']>
  onPress?: () => void
}

/** The quoted step that inspired this one. */
export const StepInspiredBy: React.FC<StepInspiredByProps> = ({ inspiredBy, onPress }) => {
  const { t } = useTranslation()
  const { authorUsername, authorAvatarUrl, excerpt } = inspiredBy

  return (
    <StepQuote
      people={[{ name: authorUsername, avatarUrl: authorAvatarUrl }]}
      text={t('common.cards.inspiredBy', { username: authorUsername })}
      excerpt={excerpt}
      onPress={onPress}
      accessibilityHint={t('common.cards.openStepHint')}
    />
  )
}
