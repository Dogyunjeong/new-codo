import type { TFunction } from 'i18next'
import { describe, expect, it } from 'vitest'
import { getShareTexts } from './getShareTexts'

const t = ((key: string) => key) as unknown as TFunction

describe('getShareTexts', () => {
  it('shares a step that others can see', () => {
    expect(getShareTexts(false, t)).toEqual({
      shareLabel: 'create.share',
      sharingLabel: 'create.sharing',
      shareFailedMessage: 'create.shareFailed',
    })
  })

  it('saves a step that only its author can see', () => {
    expect(getShareTexts(true, t)).toEqual({
      shareLabel: 'create.privateStep.save',
      sharingLabel: 'create.privateStep.saving',
      shareFailedMessage: 'create.privateStep.saveFailed',
    })
  })
})
