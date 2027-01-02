import React from 'react'
import { useTranslation } from 'react-i18next'
import { useGoBackOr } from '../../hooks/useGoBackOr'
import { ScreenFrame } from '../common/ScreenFrame'
import { ScreenHeader } from '../common/ScreenHeader'
import { partnerAppTestIds } from './communityTestIds'
import { findPartnerAppSource } from './findPartnerAppSource'
import { PartnerAppNotFound } from './PartnerAppNotFound'
import { PartnerAppSteps } from './PartnerAppSteps'

interface PartnerAppScreenProps {
  /** From the address, so it may not be a partner app. */
  source: string
}

export const PartnerAppScreen: React.FC<PartnerAppScreenProps> = ({ source: sourceParam }) => {
  const { t } = useTranslation()
  const handleBackPress = useGoBackOr('/(tabs)/discover')
  const source = findPartnerAppSource(sourceParam)

  return (
    <ScreenFrame testID={partnerAppTestIds.screen}>
      {/* Not the app's name, which stands right below it, beside the badge. */}
      <ScreenHeader title={t('partnerApp.notFound.screenTitle')} onBackPress={handleBackPress} />
      {source && <PartnerAppSteps source={source} />}
      {!source && <PartnerAppNotFound />}
    </ScreenFrame>
  )
}
