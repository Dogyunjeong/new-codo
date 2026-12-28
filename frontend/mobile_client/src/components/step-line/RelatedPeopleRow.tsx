import React from 'react'
import { useTranslation } from 'react-i18next'
import { getNamedPeople } from './peopleNames'
import { RelatedPeopleOffLine } from './RelatedPeopleOffLine'
import { RelatedPeopleOnLine } from './RelatedPeopleOnLine'
import { getRelatedPeopleCount, getRelatedPeopleText } from './relatedPeopleText'
import type { RelatedPeopleRowProps } from './relatedPeopleTypes'

/** What a step led to: "You and 2 others related to this step". */
export const RelatedPeopleRow: React.FC<RelatedPeopleRowProps> = ({
  people,
  totalCount,
  relatedStep = 'thisStep',
  quote = '',
  position,
  leaves,
  isBranchShown = true,
  onPress,
  testID,
}) => {
  const { t, i18n } = useTranslation()
  const text = getRelatedPeopleText({ people, totalCount, relatedStep }, t, i18n.language)

  if (!text) {
    return null
  }

  const hasSeveralPeople = getRelatedPeopleCount(people, totalCount) > 1
  const sharedProps = {
    people: getNamedPeople(people),
    text,
    quote: quote.trim(),
    pressHint: hasSeveralPeople
      ? t('common.stepLine.relatedListHint')
      : t('common.cards.openStepHint'),
    onPress,
    testID,
  }

  if (!position) {
    return <RelatedPeopleOffLine {...sharedProps} />
  }

  return (
    <RelatedPeopleOnLine
      {...sharedProps}
      position={position}
      leaves={leaves}
      isBranchShown={isBranchShown}
    />
  )
}
