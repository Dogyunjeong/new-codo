import { auth } from './auth'
import { common } from './common'
import { community } from './community'
import { create } from './create'
import { discover } from './discover'
import { feed } from './feed'
import { home } from './home'
import { journey } from './journey'
import { partnerApp } from './partnerApp'
import { profile } from './profile'
import { relatedSteps } from './relatedSteps'
import { step } from './step'
import { stepDate } from './stepDate'
import { stepVisibility } from './stepVisibility'

export const englishTranslations = {
  common,
  feed,
  home,
  step,
  create,
  profile,
  journey,
  discover,
  community,
  partnerApp,
  auth,
  stepVisibility,
  stepDate,
  relatedSteps,
} as const
