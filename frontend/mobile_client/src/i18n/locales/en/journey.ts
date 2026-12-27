import { journeyDetail } from './journey/journeyDetail'
import { journeyForm } from './journey/journeyForm'
import { myJourneys } from './journey/myJourneys'

export const journey = {
  stepTitle: 'Step',
  myJourneys,
  detail: journeyDetail,
  form: journeyForm,
} as const
