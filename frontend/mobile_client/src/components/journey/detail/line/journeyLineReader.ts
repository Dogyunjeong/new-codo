/** Who reads the journey, and whose journey it is */
export interface JourneyLineReader {
  isOwnJourney: boolean
  viewerId?: string
  ownerFirstName: string
}
