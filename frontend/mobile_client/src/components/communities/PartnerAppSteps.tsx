import { PARTNER_APPS, PostSource } from '@base/shared-types'
import React, { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FeedService } from '../../services/FeedService'
import { EmptyState } from '../common/EmptyState'
import { FilterPillRow } from '../discover/FilterPillRow'
import { partnerAppTestIds } from './communityTestIds'
import { PartnerAppIntro } from './PartnerAppIntro'
import { ALL_LANGUAGES, getLanguageLabel, getPartnerAppEmptyTitle } from './partnerAppTexts'
import { StepFeedList } from './StepFeedList'

interface PartnerAppStepsProps {
  source: PostSource
}

/** The steps people shared from a partner app, with a filter by the language they learn. */
export const PartnerAppSteps: React.FC<PartnerAppStepsProps> = ({ source }) => {
  const { t } = useTranslation()
  const [chosenLanguage, setChosenLanguage] = useState<string>()
  const language = chosenLanguage ?? ALL_LANGUAGES
  const { communityId, learningLanguages } = PARTNER_APPS[source]
  const name = t(`partnerApp.names.${source}`)

  const emptyTitle = getPartnerAppEmptyTitle(source, language, t)
  // Nothing is read out for the list the page opens with.
  const announcements = chosenLanguage
    ? {
        loaded: t('partnerApp.loadedLanguage', { language: getLanguageLabel(language, t) }),
        empty: emptyTitle,
      }
    : undefined

  // Another language gives another function, which starts the list over.
  const loadPage = useCallback(
    (cursor?: string) => {
      const filter = language === ALL_LANGUAGES ? {} : { learningLanguage: language }
      return FeedService.getInstance().getPartnerAppSteps(source, filter, cursor)
    },
    [language, source],
  )

  return (
    <StepFeedList
      loadPage={loadPage}
      header={
        <>
          <PartnerAppIntro name={name} communityId={communityId} />
          <FilterPillRow
            filters={[ALL_LANGUAGES, ...learningLanguages]}
            selectedFilter={language}
            onFilterPress={setChosenLanguage}
            getLabel={(filter) => getLanguageLabel(filter, t)}
            getPillTestID={partnerAppTestIds.languagePill}
            accessibilityLabel={t('partnerApp.languagesLabel')}
          />
        </>
      }
      stepsTitle={t('partnerApp.stepsTitle')}
      emptyState={
        <EmptyState
          testID={partnerAppTestIds.emptyState}
          title={emptyTitle}
          message={t('partnerApp.empty.message', { app: name })}
        />
      }
      errorTitle={t('partnerApp.errorTitle')}
      refreshFailedMessage={t('partnerApp.refreshFailed')}
      announcements={announcements}
      getStepTestID={partnerAppTestIds.step}
      testID={partnerAppTestIds.steps}
    />
  )
}
