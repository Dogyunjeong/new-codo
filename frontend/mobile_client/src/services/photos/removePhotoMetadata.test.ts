import { beforeEach, describe, expect, it, vi } from 'vitest';
import { removePhotoMetadata } from './removePhotoMetadata';

const { manipulate, renderAsync, saveAsync } = vi.hoisted(() => ({
  manipulate: vi.fn(),
  renderAsync: vi.fn(),
  saveAsync: vi.fn(),
}));

vi.mock('expo-image-manipulator', () => ({
  ImageManipulator: { manipulate },
  SaveFormat: { JPEG: 'jpeg', PNG: 'png' },
}));

describe('removePhotoMetadata', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    manipulate.mockReturnValue({ renderAsync });
    renderAsync.mockResolvedValue({ saveAsync });
    saveAsync.mockResolvedValue({ uri: 'file:///cache/redrawn.jpg' });
  });

  it('returns the redrawn photo, not the one that was picked', async () => {
    expect(await removePhotoMetadata('file:///picked/holiday.jpg')).toBe(
      'file:///cache/redrawn.jpg',
    );
    expect(manipulate).toHaveBeenCalledWith('file:///picked/holiday.jpg');
  });

  it.each(['file:///a.png', 'file:///A.PNG', 'data:image/png;base64,AAAA'])(
    'keeps %s a PNG',
    async (photoUri) => {
      await removePhotoMetadata(photoUri);

      expect(saveAsync).toHaveBeenCalledWith({ format: 'png' });
    },
  );

  it.each(['file:///a.jpg', 'file:///a.heic', 'file:///a.webp', 'data:image/jpeg;base64,AAAA'])(
    'turns %s into a JPEG',
    async (photoUri) => {
      await removePhotoMetadata(photoUri);

      expect(saveAsync).toHaveBeenCalledWith(expect.objectContaining({ format: 'jpeg' }));
    },
  );

  it('fails instead of returning the photo with its hidden data', async () => {
    renderAsync.mockRejectedValue(new Error('This photo cannot be read'));

    await expect(removePhotoMetadata('file:///broken.jpg')).rejects.toThrow('cannot be read');
  });
});
