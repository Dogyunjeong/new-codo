import type { TFunction } from 'i18next'
import { describe, expect, it } from 'vitest'
import { getStepShortText } from './getStepShortText'

const translateToKey = ((key: string) => key) as unknown as TFunction

describe('getStepShortText', () => {
  it('is the text of the step', () => {
    expect(
      getStepShortText({ text: ' Bought real paper. ', hasPhotos: true }, translateToKey),
    ).toBe('Bought real paper.')
  })

  it('names what a step without words holds', () => {
    expect(getStepShortText({ text: ' ', hasPhotos: true }, translateToKey)).toBe(
      'common.stepLine.photoStep',
    )
    expect(getStepShortText({ text: '', hasPhotos: false }, translateToKey)).toBe(
      'common.stepLine.linkStep',
    )
  })
})
