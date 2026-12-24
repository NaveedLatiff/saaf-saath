// Smaller before sending. Drawing it again also removes the place hidden in the photo.
export async function shrink(file) {
  const image = await createImageBitmap(file, { imageOrientation: 'from-image' }), k = Math.min(1, 1600 / Math.max(image.width, image.height));
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(image.width * k), height: Math.round(image.height * k) });
  canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
  return new Promise((ok, no) => canvas.toBlob(b => (b ? ok(b) : no(new Error('We could not read that photo.'))), 'image/jpeg', .82));
}
