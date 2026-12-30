import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { shareLink } from './shareLink'

const { platform, sharePhone } = vi.hoisted(() => ({
  platform: { OS: 'web' },
  sharePhone: vi.fn(),
}))

vi.mock('react-native', () => ({ Platform: platform, Share: { share: sharePhone } }))
vi.mock('expo-linking', () => ({ createURL: (path: string) => `https://ziririt.test/${path}` }))

const link = { message: 'My journey', path: 'journey/1' }
const url = 'https://ziririt.test/journey/1'

describe('shareLink', () => {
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

  it('puts the link in the message on a phone', async () => {
    platform.OS = 'android'

    await expect(shareLink(link)).resolves.toBe('shareSheetClosed')
    expect(sharePhone).toHaveBeenCalledWith({ message: `My journey\n${url}` })
  })

  it('shares the message and the link in a browser', async () => {
    await expect(shareLink(link)).resolves.toBe('shareSheetClosed')
    expect(share).toHaveBeenCalledWith({ text: 'My journey', url })
    expect(writeText).not.toHaveBeenCalled()
  })

  it('copies nothing when the person closes the sheet', async () => {
    share.mockRejectedValue(Object.assign(new Error(), { name: 'AbortError' }))

    await expect(shareLink(link)).resolves.toBe('shareSheetClosed')
    expect(writeText).not.toHaveBeenCalled()
  })

  it.each(['InvalidStateError', 'NotAllowedError'])('copies the link after %s', async (name) => {
    share.mockRejectedValue(Object.assign(new Error(), { name }))

    await expect(shareLink(link)).resolves.toBe('copied')
    expect(writeText).toHaveBeenCalledWith(url)
  })

  it('copies the link in a browser without a share sheet', async () => {
    vi.stubGlobal('navigator', { clipboard: { writeText } })

    await expect(shareLink(link)).resolves.toBe('copied')
    expect(writeText).toHaveBeenCalledWith(url)
  })
})
