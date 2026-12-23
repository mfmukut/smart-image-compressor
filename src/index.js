const formats = ['image/jpeg', 'image/png', 'image/webp'];
let tail = Promise.resolve();

export function compressImage(source, options = {}) {
  const job = tail.then(() => encode(source, options));
  tail = job.then(() => {}, () => {});
  return job;
}

async function encode(source, {
  maxEdge = 1920, maxBytes = 1024 * 1024, type = 'image/webp',
  quality = 0.86, crop, keepOriginal = false
}) {
  if (!(source instanceof Blob) || !formats.includes(source.type))
    throw new TypeError('Select a JPEG, PNG or WebP blob.');
  if (!formats.includes(type)) throw new TypeError('Unsupported output type.');
  if (![maxEdge, maxBytes].every(n => Number.isSafeInteger(n) && n > 0) ||
      maxEdge > 8192 || !Number.isFinite(quality) || quality <= 0 || quality > 1)
    throw new RangeError('Invalid image limits or quality.');

  const bitmap = await createImageBitmap(source);
  const surface = document.createElement('canvas');
  try {
    const { x, y, width, height } = crop === undefined
      ? { x: 0, y: 0, width: bitmap.width, height: bitmap.height } : crop;
    if (![x, y, width, height].every(Number.isSafeInteger) ||
        x < 0 || y < 0 || width < 1 || height < 1 ||
        x + width > bitmap.width || y + height > bitmap.height)
      throw new RangeError('Crop must fit inside the decoded image.');

    let edge = Math.min(maxEdge, Math.max(width, height));
    const originalFits = keepOriginal && !crop && source.type === type &&
      source.size <= maxBytes && Math.max(width, height) <= maxEdge;
    const ctx = surface.getContext('2d');
    if (!ctx) throw new Error('Canvas is unavailable.');
    while (edge >= 1) {
      const ratio = edge / Math.max(width, height);
      surface.width = Math.max(1, Math.round(width * ratio));
      surface.height = Math.max(1, Math.round(height * ratio));
      ctx.imageSmoothingQuality = 'high';
      if (type === 'image/jpeg') {
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, surface.width, surface.height);
      }
      ctx.drawImage(bitmap, x, y, width, height, 0, 0, surface.width, surface.height);
      for (const factor of type === 'image/png' ? [1] : [1, 0.85, 0.7]) {
        const blob = await new Promise(resolve => surface.toBlob(resolve, type, quality * factor));
        if (blob?.type !== type) throw new Error('Requested encoder is unavailable.');
        if (originalFits && source.size <= blob.size)
          return { blob: source, width, height, original: true };
        if (blob.size <= maxBytes)
          return { blob, width: surface.width, height: surface.height, original: false };
      }
      edge = Math.floor(edge * 0.75);
    }
    throw new RangeError('Cannot satisfy the byte limit.');
  } finally {
    bitmap.close();
    surface.width = surface.height = 0;
  }
}
