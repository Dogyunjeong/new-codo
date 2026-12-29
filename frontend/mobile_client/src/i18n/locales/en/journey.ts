import { journeyDetail } from './journey/journeyDetail'
import { journeyForm } from './journey/journeyForm'
import { journeySteps } from './journey/journeySteps'
import { myJourneys } from './journey/myJourneys'

export const journey = {
  myJourneys,
  detail: journeyDetail,
  steps: journeySteps,
  form: journeyForm,
} as const
