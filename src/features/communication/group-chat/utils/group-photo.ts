export async function encodeGroupPhoto(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10_000_000) {
    throw new Error('Choose a JPEG, PNG or WebP image under 10 MB.');
  }
  const image = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    const side = Math.min(image.width, image.height);
    canvas.width = 192;
    canvas.height = 192;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Image preview is unavailable on this device.');
    context.drawImage(
      image,
      (image.width - side) / 2,
      (image.height - side) / 2,
      side,
      side,
      0,
      0,
      192,
      192,
    );
    const photo = canvas.toDataURL('image/jpeg', 0.78);
    if (photo.length > 65_536) throw new Error('Choose a smaller group photo.');
    return photo;
  } finally {
    image.close();
  }
}
