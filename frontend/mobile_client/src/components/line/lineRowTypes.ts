import type { ReactElement } from 'react'
import type { LinePosition } from './linePositions'

/** The line above the marker: drawn, dotted because nothing happened yet, or missing on a first step. */
export type LineEntrance = 'solid' | 'open' | 'none'

/** Where the line goes below the marker, dotted when the journey is still open, or nowhere. */
export type LineExit = LinePosition | 'open' | 'none'

/** An element, such as an avatar or a LineRing, sits on the line with some empty space around it. It may be pressable. */
export type LineMarkerKind = 'dot' | 'turningPoint' | 'hollow' | ReactElement

/** Another person's grey curve: it comes in from the right, or goes out to the right. */
export type LineCurve = 'joins' | 'branches'
