import { journeyDetail } from './journey/journeyDetail'
import { journeyForm } from './journey/journeyForm'
import { myJourneys } from './journey/myJourneys'

export const journey = {
  myJourneys,
  detail: journeyDetail,
  form: journeyForm,
} as const
