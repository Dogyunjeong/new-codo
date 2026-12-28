import { JourneyLineStep } from '@base/shared-types'
import { getPersonName } from '../../../feed/personNames'

/** A row about people without any name would be empty, so the line has to run on without it. */
export const hasNamedInspiration = ({ inspiredBy }: JourneyLineStep): boolean =>
  Boolean(inspiredBy && (inspiredBy.authorDisplayName || inspiredBy.authorUsername).trim())

export const hasNamedRelatedPeople = ({ outcome }: JourneyLineStep): boolean =>
  outcome.peopleCount > 0 && outcome.people.some((person) => getPersonName(person).trim() !== '')
