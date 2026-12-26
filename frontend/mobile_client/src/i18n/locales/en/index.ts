import { auth } from './auth'
import { common } from './common'
import { create } from './create'
import { discover } from './discover'
import { feed } from './feed'
import { journey } from './journey'
import { profile } from './profile'

export const englishTranslations = { common, feed, create, profile, journey, discover, auth } as const
