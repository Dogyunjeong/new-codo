import { journeyDetail } from './journey/journeyDetail'
import { journeyForm } from './journey/journeyForm'
import { journeyLine } from './journey/journeyLine'
import { myJourneys } from './journey/myJourneys'

export const journey = {
  myJourneys,
  detail: journeyDetail,
  line: journeyLine,
  form: journeyForm,
} as const
