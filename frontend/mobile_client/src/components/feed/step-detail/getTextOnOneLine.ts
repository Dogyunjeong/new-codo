/** The words of several lines on one, for where only the start of a text shows. */
export const getTextOnOneLine = (text: string): string => text.replace(/\s+/g, ' ').trim()
