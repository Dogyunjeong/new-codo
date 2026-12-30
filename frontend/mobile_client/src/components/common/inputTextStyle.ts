import type { TextStyle } from 'react-native'
import { Theme } from '../../constants/theme'

/** The typed text of a field that stands in a bordered box. */
export const createInputTextStyle = (theme: Theme): TextStyle => ({
  ...theme.typography.body,
  // Safari on iPhone zooms the page into fields with text smaller than 16px.
  fontSize: 16,
  // A line height pushes the text of a one-line field off centre on iOS.
  lineHeight: undefined,
  color: theme.colors.primaryText,
  // The border of the box shows the focus instead of the browser's outline.
  // Browsers ignore the width of their default outline style, so set both.
  outlineStyle: 'solid',
  outlineWidth: 0,
})
