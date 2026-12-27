import { ImageManipulator, SaveFormat, type SaveOptions } from 'expo-image-manipulator';

const JPEG_OPTIONS: SaveOptions = { format: SaveFormat.JPEG, compress: 0.8 };
const PNG_OPTIONS: SaveOptions = { format: SaveFormat.PNG };

/** A PNG stays one, because JPEG turns its clear areas black. */
const getSaveOptions = (photoUri: string): SaveOptions => {
  if (/^data:image\/png|\.png$/i.test(photoUri)) {
    return PNG_OPTIONS;
  }

  return JPEG_OPTIONS;
};

/**
 * Draws the photo again and returns the address of the new file, which holds only
 * the picture: no location, camera, date or other hidden data.
 *
 * The photo picker cannot be trusted with this. On Android it copies the location
 * into the smaller photo it makes, on iOS it hands over GIF, WebP and BMP files
 * as they are, and in the browser it never changes a file.
 */
export const removePhotoMetadata = async (photoUri: string): Promise<string> => {
  const context = ImageManipulator.manipulate(photoUri);
  const image = await context.renderAsync();
  const { uri } = await image.saveAsync(getSaveOptions(photoUri));

  return uri;
};
