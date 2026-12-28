interface WritingRowLineOptions {
  hasStepAbove: boolean
  isSharing: boolean
}

interface WritingRowLine {
  enters: 'solid' | 'none'
  marker: 'dot' | 'hollow'
}

/** The marker stays hollow until the step is on its way to becoming part of the journey. */
export const getWritingRowLine = ({
  hasStepAbove,
  isSharing,
}: WritingRowLineOptions): WritingRowLine => ({
  enters: hasStepAbove ? 'solid' : 'none',
  marker: isSharing ? 'dot' : 'hollow',
})
