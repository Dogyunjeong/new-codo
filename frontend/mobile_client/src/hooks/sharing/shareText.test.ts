import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SHARE_SHEET_ALREADY_OPEN_ERROR, SHARE_SHEET_DISMISSED_ERROR } from './browserShareSheet'
import { shareText } from './shareText'

const { platform, sharePhone } = vi.hoisted(() => ({
  platform: { OS: 'web' },
  sharePhone: vi.fn(),
}))

vi.mock('react-native', () => ({ Platform: platform, Share: { share: sharePhone } }))

const browserError = (name: string) => Object.assign(new Error(name), { name })

describe('shareText', () => {
  const share = vi.fn()
  const writeText = vi.fn()

  beforeEach(() => {
    vi.resetAllMocks()
    platform.OS = 'web'
    vi.stubGlobal('navigator', { share, clipboard: { writeText } })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('opens the share sheet of a phone', async () => {
    platform.OS = 'ios'

    await expect(shareText('Ran 5 km')).resolves.toBe('shareSheetClosed')
    expect(sharePhone).toHaveBeenCalledWith({ message: 'Ran 5 km' })
    expect(share).not.toHaveBeenCalled()
  })

  it('opens the share sheet of a browser', async () => {
    await expect(shareText('Ran 5 km')).resolves.toBe('shareSheetClosed')
    expect(share).toHaveBeenCalledWith({ text: 'Ran 5 km' })
  })

  it('copies the text in a browser without a share sheet', async () => {
    vi.stubGlobal('navigator', { clipboard: { writeText } })

    await expect(shareText('Ran 5 km')).resolves.toBe('copied')
    expect(writeText).toHaveBeenCalledWith('Ran 5 km')
  })

  it('does not fail when the person closes the sheet', async () => {
    share.mockRejectedValue(browserError(SHARE_SHEET_DISMISSED_ERROR))

    await expect(shareText('Ran 5 km')).resolves.toBe('shareSheetClosed')
  })

  it('fails on a sheet that is already open, unless the caller calls that harmless', async () => {
    share.mockRejectedValue(browserError(SHARE_SHEET_ALREADY_OPEN_ERROR))

    await expect(shareText('Ran 5 km')).rejects.toThrow(SHARE_SHEET_ALREADY_OPEN_ERROR)
    await expect(
      shareText('Ran 5 km', { harmlessBrowserErrors: [SHARE_SHEET_ALREADY_OPEN_ERROR] }),
    ).resolves.toBe('shareSheetClosed')
  })

  it('fails on any other error, without copying', async () => {
    share.mockRejectedValue(browserError('NotAllowedError'))

    await expect(shareText('Ran 5 km')).rejects.toThrow('NotAllowedError')
    expect(writeText).not.toHaveBeenCalled()
  })
})
