import type { StepMoment } from '@base/shared-types'
import {
  NewStepDraft,
  NewStepInspiration,
  STEP_CONTENT_MAX_LENGTH,
  STEP_PHOTOS_MAX_COUNT,
} from '../../components/create/newStepTypes'
import { parseLinkUrl } from './linkUrl'

type StoredFields = Record<string, unknown>

const isStoredFields = (value: unknown): value is StoredFields =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isFilledText = (value: unknown): value is string =>
  typeof value === 'string' && value.length > 0

const parseContent = (value: unknown): string => {
  if (!isFilledText(value)) {
    return ''
  }

  return value.slice(0, STEP_CONTENT_MAX_LENGTH)
}

const parsePhotoUris = (value: unknown): string[] => {
  if (!Array.isArray(value)) {
    return []
  }

  return value.filter(isFilledText).slice(0, STEP_PHOTOS_MAX_COUNT)
}

const parseMoment = (value: unknown): StepMoment => {
  if (value === 'up' || value === 'down') {
    return value
  }

  return null
}

const parseInspiration = (value: unknown): NewStepInspiration | null => {
  if (!isStoredFields(value)) {
    return null
  }

  const { stepId, authorUsername, authorDisplayName, authorAvatarUrl, excerpt, moment } = value

  // A step with only photos has an empty excerpt.
  if (!isFilledText(stepId) || !isFilledText(authorUsername) || typeof excerpt !== 'string') {
    return null
  }

  return {
    stepId,
    authorUsername,
    authorDisplayName: isFilledText(authorDisplayName) ? authorDisplayName : undefined,
    authorAvatarUrl: isFilledText(authorAvatarUrl) ? authorAvatarUrl : undefined,
    excerpt,
    moment: parseMoment(moment),
  }
}

/** Drafts from before the choice existed are public. A choice that can't be read must not publish the step. */
const parseIsPrivate = (value: unknown): boolean => value !== undefined && value !== false

/** Null, which is today, for anything but a past date as `JSON.stringify` writes it. */
const parseHappenedAt = (value: unknown): Date | null => {
  if (!isFilledText(value)) {
    return null
  }

  const happenedAt = new Date(value)

  if (Number.isNaN(happenedAt.getTime()) || happenedAt.toISOString() !== value) {
    return null
  }

  return happenedAt.getTime() > Date.now() ? null : happenedAt
}

const parseJson = (storedText: string): unknown => {
  try {
    return JSON.parse(storedText)
  } catch {
    return null
  }
}

/**
 * Reads a stored draft without trusting it: an older version of the app may have
 * written it. A field that makes no sense is left empty, so the text survives.
 * Only the audience is not left empty then: it becomes private.
 */
export const parseNewStepDraft = (storedText: string): NewStepDraft | null => {
  const storedFields = parseJson(storedText)

  if (!isStoredFields(storedFields)) {
    return null
  }

  return {
    stepId: isFilledText(storedFields.stepId) ? storedFields.stepId : null,
    journeyId: isFilledText(storedFields.journeyId) ? storedFields.journeyId : null,
    content: parseContent(storedFields.content),
    photoUris: parsePhotoUris(storedFields.photoUris),
    linkUrl: isFilledText(storedFields.linkUrl) ? parseLinkUrl(storedFields.linkUrl) : null,
    moment: parseMoment(storedFields.moment),
    isMilestone: storedFields.isMilestone === true,
    inspiration: parseInspiration(storedFields.inspiration),
    isPrivate: parseIsPrivate(storedFields.isPrivate),
    happenedAt: parseHappenedAt(storedFields.happenedAt),
  }
}
