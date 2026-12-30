interface HorizontalPlace {
  x: number
  width: number
}

interface PillRowView {
  /** Of the pill, from the start of the row */
  pill: HorizontalPlace
  /** How far the row is scrolled */
  scrollOffset: number
  /** Of the part of the row that is on screen */
  visibleWidth: number
}

/** Shows a bit of the next pill too, so that it is clear that there are more. */
const ROOM_BESIDE_PILL = 40

/** Where to scroll the row, or null when the pill is already in view. */
export const getScrollOffsetToShowPill = ({
  pill,
  scrollOffset,
  visibleWidth,
}: PillRowView): number | null => {
  const pillEnd = pill.x + pill.width

  if (pill.x < scrollOffset) {
    return Math.max(pill.x - ROOM_BESIDE_PILL, 0)
  }

  if (pillEnd <= scrollOffset + visibleWidth) {
    return null
  }

  // A pill wider than the row shows its start.
  return Math.min(pillEnd + ROOM_BESIDE_PILL - visibleWidth, pill.x)
}
