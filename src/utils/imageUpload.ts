export function resizeImageFileToDataUrl(
  file: File,
  maxDimension = 1200,
  quality = 0.8,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected image file.'));
    reader.onload = () => {
      const rawDataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawDataUrl) {
        reject(new Error('Empty image data.'));
        return;
      }

      const img = new Image();
      img.onerror = () => resolve(rawDataUrl);
      img.onload = () => {
        try {
          const { naturalWidth, naturalHeight } = img;
          if (!naturalWidth || !naturalHeight) {
            resolve(rawDataUrl);
            return;
          }

          const renderScaled = (limit: number, q: number, allowPng: boolean): string => {
            const scale = Math.min(1, limit / Math.max(naturalWidth, naturalHeight));
            const targetWidth = Math.max(1, Math.round(naturalWidth * scale));
            const targetHeight = Math.max(1, Math.round(naturalHeight * scale));

            const canvas = document.createElement('canvas');
            canvas.width = targetWidth;
            canvas.height = targetHeight;
            const ctx = canvas.getContext('2d');
            if (!ctx) return rawDataUrl;

            ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
            const outputType =
              allowPng && file.type === 'image/png' && rawDataUrl.length < 180_000 ? 'image/png' : 'image/jpeg';
            return canvas.toDataURL(outputType, q) || rawDataUrl;
          };

          let compressed = renderScaled(maxDimension, quality, true);
          if (compressed.length > 420_000) {
            compressed = renderScaled(Math.min(maxDimension, 960), 0.72, false);
          }
          resolve(compressed);
        } catch {
          resolve(rawDataUrl);
        }
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}
