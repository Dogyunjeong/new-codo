import { auth } from './auth'
import { common } from './common'
import { create } from './create'
import { discover } from './discover'
import { feed } from './feed'
import { journey } from './journey'
import { profile } from './profile'
import { relatedSteps } from './relatedSteps'
import { stepDate } from './stepDate'
import { stepVisibility } from './stepVisibility'

export const englishTranslations = {
  common,
  feed,
  create,
  profile,
  journey,
  discover,
  auth,
  stepVisibility,
  stepDate,
  relatedSteps,
} as const
