/** Someone shown beside a step. `name` is their full name, or their username when they have none. */
export interface StepPerson {
  name: string
  avatarUrl?: string
  /** The reader, who is written as "You" */
  isMe?: boolean
}
