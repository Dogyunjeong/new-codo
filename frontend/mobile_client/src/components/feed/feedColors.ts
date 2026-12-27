import { Theme } from '../../constants/theme'

/** The page behind the cards: darker than a card in both schemes, so the cards stand out. */
export const getFeedBackgroundColor = (theme: Theme): string => {
  if (theme.colorScheme === 'dark') {
    return theme.colors.background
  }

  return theme.colors.surfaceMuted
}
