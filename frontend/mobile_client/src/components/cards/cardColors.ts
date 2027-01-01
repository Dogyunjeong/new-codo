import { Theme } from '../../constants/theme'

interface CardColors {
  card: string
  divider: string
  /** A block inside a card, such as the inspired-by quote */
  inset: string
  insetBar: string
  /** An earlier step in a card, dark in both schemes */
  tile: string
  onTile: string
}

const TILE_COLORS = { tile: '#374151', onTile: '#FFFFFF' }

const lightCardColors = (theme: Theme): CardColors => ({
  card: theme.colors.background,
  divider: theme.colors.surfaceMuted,
  inset: theme.colors.surface,
  insetBar: '#D1D5DB',
  ...TILE_COLORS,
})

const darkCardColors = (theme: Theme): CardColors => ({
  card: theme.colors.surface,
  divider: theme.colors.surfaceMuted,
  inset: theme.colors.surfaceMuted,
  insetBar: '#4B5563',
  ...TILE_COLORS,
})

/** On a dark page a card is lighter than the page, so each scheme picks its own layers. */
export const getCardColors = (theme: Theme): CardColors => {
  if (theme.colorScheme === 'dark') {
    return darkCardColors(theme)
  }

  return lightCardColors(theme)
}

/** The page behind the cards: darker than a card in both schemes, so the cards stand out. */
export const getCardListBackgroundColor = (theme: Theme): string => {
  if (theme.colorScheme === 'dark') {
    return theme.colors.background
  }

  return theme.colors.surfaceMuted
}

/** The frame that every card on the grey page has */
export const getCardFrame = (theme: Theme) => ({
  ...theme.shadows.sm,
  borderRadius: theme.borderRadius.lg,
  backgroundColor: getCardColors(theme).card,
})
