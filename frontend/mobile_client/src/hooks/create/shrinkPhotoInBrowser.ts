/** Sharp on a full-width card, and small enough for four photos in a stored draft */
const LONGEST_SIDE_PX = 1600
const JPEG_QUALITY = 0.8

const loadImage = (photoUri: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = document.createElement('img')
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('The browser cannot read this photo'))
    image.src = photoUri
  })

/**
 * Redraws a photo as a smaller JPEG data address. Web only. Rejects for files the
 * browser cannot show, such as HEIC in Chrome, because other people could not see
 * them either.
 */
export const shrinkPhotoInBrowser = async (photoUri: string): Promise<string> => {
  const image = await loadImage(photoUri)
  const scale = Math.min(1, LONGEST_SIDE_PX / Math.max(image.naturalWidth, image.naturalHeight))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(image.naturalWidth * scale)
  canvas.height = Math.round(image.naturalHeight * scale)
  const canvasContext = canvas.getContext('2d')

  if (!canvasContext || canvas.width === 0 || canvas.height === 0) {
    throw new Error('The browser cannot redraw this photo')
  }

  // JPEG has no transparency; without this, clear areas turn black.
  canvasContext.fillStyle = '#FFFFFF'
  canvasContext.fillRect(0, 0, canvas.width, canvas.height)
  canvasContext.drawImage(image, 0, 0, canvas.width, canvas.height)

  return canvas.toDataURL('image/jpeg', JPEG_QUALITY)
}
