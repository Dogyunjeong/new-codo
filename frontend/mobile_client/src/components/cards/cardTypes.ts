export type JourneyCategory =
  | 'career'
  | 'healing'
  | 'parenting'
  | 'mindfulness'
  | 'health'
  | 'learning'
  | 'creativity'
  | 'other'

export interface StepCardData {
  id: string
  author: {
    userId: string
    displayName: string
    username: string
    avatarUrl?: string
  }
  journey: {
    journeyId: string
    title: string
    category: JourneyCategory
    stepsCount: number
  } | null
  content: string
  photoUrls: string[]
  linkUrl?: string
  hashtags: string[]
  moment: 'up' | 'down' | null
  isMilestone: boolean
  inspiredBy: {
    stepId: string
    authorUsername: string
    authorAvatarUrl?: string
    excerpt: string
  } | null
  createdAt: Date
  likesCount: number
  commentsCount: number
  isLikedByMe: boolean
  isSavedByMe: boolean
}

export interface JourneyCardData {
  id: string
  userId: string
  title: string
  description: string
  category: JourneyCategory
  emoji?: string
  color?: string
  coverImageUrl?: string
  stepsCount: number
  isPrivate: boolean
  activity: 'active' | 'ongoing'
  createdAt: Date
}
