import type { TFunction } from 'i18next'

const FIRST_SHORTENED_COUNT = 10_000
const THOUSAND = 1_000
const MILLION = 1_000_000

/** Rounds down, so 999,990 does not turn into "1000K". */
const toShortAmount = (count: number, unit: number, language: string): string =>
  (Math.floor((count / unit) * 10) / 10).toLocaleString(language)

/** "1,204", and "12.4K" from ten thousand on. */
export const formatCount = (count: number, t: TFunction, language: string): string => {
  if (count >= MILLION) {
    return t('profile.view.shortCount.millions', {
      amount: toShortAmount(count, MILLION, language),
    })
  }

  if (count >= FIRST_SHORTENED_COUNT) {
    return t('profile.view.shortCount.thousands', {
      amount: toShortAmount(count, THOUSAND, language),
    })
  }

  return count.toLocaleString(language)
}
