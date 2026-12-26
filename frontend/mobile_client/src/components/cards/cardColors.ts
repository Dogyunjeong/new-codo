import { Theme } from '../../constants/theme'

interface CardColors {
  card: string
  divider: string
  /** A block inside a card, such as the inspired-by quote */
  inset: string
  insetBar: string
}

const lightCardColors = (theme: Theme): CardColors => ({
  card: theme.colors.background,
  divider: theme.colors.surfaceMuted,
  inset: theme.colors.surface,
  insetBar: '#D1D5DB',
})

const darkCardColors = (theme: Theme): CardColors => ({
  card: theme.colors.surface,
  divider: theme.colors.surfaceMuted,
  inset: theme.colors.surfaceMuted,
  insetBar: '#4B5563',
})

/** On a dark page a card is lighter than the page, so each scheme picks its own layers. */
export const getCardColors = (theme: Theme): CardColors => {
  if (theme.colorScheme === 'dark') {
    return darkCardColors(theme)
  }

  return lightCardColors(theme)
}
