const maxSide = 1200;

// Resizing here keeps uploads small and keeps image work off the Worker (ADR 0001).
export async function resizePhoto(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext('2d');
  if (!context) {
    bitmap.close();
    throw new Error('Canvas 2D context unavailable');
  }
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const webp = await encode(canvas, 'image/webp', 0.8);
  // Browsers that cannot encode WebP (Safari) silently return PNG instead.
  if (webp?.type === 'image/webp') {
    return webp;
  }
  const jpeg = await encode(canvas, 'image/jpeg', 0.82);
  if (!jpeg) {
    throw new Error('Could not encode the photo');
  }
  return jpeg;
}

function encode(canvas: HTMLCanvasElement, type: string, quality: number) {
  return new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, type, quality);
  });
}
