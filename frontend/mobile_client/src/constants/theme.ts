/**
 * Each Inter weight is its own font file, so a weight is chosen with
 * `fontFamily` and never with `fontWeight`: setting both makes the web draw a
 * fake bold and makes Android fall back to the system font.
 */
export const fontFamilies = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semiBold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const

export interface ThemeColors {
  /** Main actions: filled buttons, the active pill, the round + button */
  primary: string
  /** Text and icons on top of `primary` */
  onPrimary: string

  primaryText: string
  secondaryText: string
  tertiaryText: string

  background: string
  surface: string
  surfaceMuted: string
  /** Bottom sheets and dialogs */
  sheet: string
  /** Dims the screen behind a sheet or dialog */
  scrim: string
  border: string
  /** The handle on top of a sheet */
  insetBar: string

  success: string
  danger: string
  warning: string
  info: string
}

const semanticColors = {
  success: '#10B981', // Green
  warning: '#F59E0B', // Orange
  info: '#3B82F6', // Blue
}

const lightColors: ThemeColors = {
  primary: '#111827',
  onPrimary: '#FFFFFF',
  primaryText: '#1F2937',
  secondaryText: '#6B7280',
  tertiaryText: '#9CA3AF',
  background: '#FFFFFF',
  surface: '#F9FAFB',
  surfaceMuted: '#F3F4F6',
  sheet: '#FFFFFF',
  scrim: 'rgba(17, 24, 39, 0.5)',
  border: '#E5E7EB',
  insetBar: '#D1D5DB',
  danger: '#B91C1C',
  ...semanticColors,
}

const darkColors: ThemeColors = {
  primary: '#F9FAFB',
  onPrimary: '#111827',
  primaryText: '#F3F4F6',
  secondaryText: '#9CA3AF',
  tertiaryText: '#6B7280',
  background: '#0B0F19',
  surface: '#111827',
  surfaceMuted: '#1F2937',
  sheet: '#111827',
  scrim: 'rgba(0, 0, 0, 0.6)',
  border: '#374151',
  insetBar: '#4B5563',
  danger: '#FCA5A5',
  ...semanticColors,
}

const sharedTokens = {
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
    xxxl: 32,
  },
  
  borderRadius: {
    sm: 4,
    md: 6,
    lg: 8,
    xl: 12,
    xxl: 16,
    full: 999,
  },
  
  typography: {
    // The app name on Home, and the title of every other tab
    tabScreenTitle: {
      fontSize: 20,
      fontFamily: fontFamilies.regular,
      lineHeight: 28,
    },
    // Screen headers
    screenHeader: {
      fontSize: 17,
      fontFamily: fontFamilies.semiBold,
      lineHeight: 22,
    },
    // Section titles
    sectionTitle: {
      fontSize: 16,
      fontFamily: fontFamilies.semiBold,
      lineHeight: 20,
    },
    // User names
    userName: {
      fontSize: 15,
      fontFamily: fontFamilies.semiBold,
      lineHeight: 20,
    },
    // The name of a journey at the top of its page
    journeyName: {
      fontSize: 20,
      fontFamily: fontFamilies.regular,
      lineHeight: 28,
    },
    // What the app asks, such as "What happened next?"
    question: {
      fontSize: 18,
      fontFamily: fontFamilies.regular,
      lineHeight: 24,
    },
    // The words of a step on its own page
    stepWords: {
      fontSize: 18,
      fontFamily: fontFamilies.regular,
      lineHeight: 28,
    },
    // The words of a step between others, and the names of options in a sheet
    largeBody: {
      fontSize: 16,
      fontFamily: fontFamilies.regular,
      lineHeight: 24,
    },
    // Body text
    body: {
      fontSize: 14,
      fontFamily: fontFamilies.regular,
      lineHeight: 20,
    },
    // Button text
    button: {
      fontSize: 14,
      fontFamily: fontFamilies.medium,
      lineHeight: 20,
    },
    // Small text
    small: {
      fontSize: 13,
      fontFamily: fontFamilies.regular,
      lineHeight: 18,
    },
    // Caption/meta text
    caption: {
      fontSize: 12,
      fontFamily: fontFamilies.regular,
      lineHeight: 16,
    },
    // Tiny labels
    label: {
      fontSize: 11,
      fontFamily: fontFamilies.medium,
      lineHeight: 14,
    },
  },
  
  shadows: {
    sm: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 2,
      elevation: 2,
    },
    md: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 4,
      elevation: 4,
    },
    lg: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.12,
      shadowRadius: 8,
      elevation: 8,
    },
  },
}

export type Theme = typeof sharedTokens & {
  colorScheme: 'light' | 'dark'
  colors: ThemeColors
}

export const lightTheme: Theme = { ...sharedTokens, colorScheme: 'light', colors: lightColors }

export const darkTheme: Theme = { ...sharedTokens, colorScheme: 'dark', colors: darkColors }

/**
 * @deprecated Light only. Use `useTheme()` or `useThemedStyles()` instead.
 * The last screen team deletes this once no old screen imports it.
 */
export const theme = {
  ...lightTheme,
  colors: {
    ...lightColors,
    surfaceLight: lightColors.surfaceMuted,
    divider: lightColors.border,
    black: '#000000',
    white: '#FFFFFF',
  },
}
