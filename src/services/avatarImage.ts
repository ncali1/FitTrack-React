/** Edge length of the stored avatar: sharp at 3x on the 64px header square, yet only ~20 KB. */
export const AVATAR_SIZE = 192

/**
 * Turns a picked photo into a small square JPEG data URL, centre-cropped. Phone photos are
 * several megabytes, far too big for localStorage, so they're redrawn on a canvas first.
 * `createImageBitmap` with `imageOrientation: 'from-image'` applies EXIF rotation, so
 * portrait shots from the camera don't come out sideways.
 */
export async function resizeImageToAvatar(file: Blob, size = AVATAR_SIZE): Promise<string> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  try {
    const side = Math.min(bitmap.width, bitmap.height)
    const sx = (bitmap.width - side) / 2
    const sy = (bitmap.height - side) / 2

    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D context unavailable')
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, size, size)
    return canvas.toDataURL('image/jpeg', 0.85)
  } finally {
    bitmap.close()
  }
}
