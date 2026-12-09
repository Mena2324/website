export function resizeImageFileToDataUrl(
  file: File,
  maxDimension = 1600,
  quality = 0.84,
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

          const scale = Math.min(1, maxDimension / Math.max(naturalWidth, naturalHeight));
          const targetWidth = Math.max(1, Math.round(naturalWidth * scale));
          const targetHeight = Math.max(1, Math.round(naturalHeight * scale));

          const canvas = document.createElement('canvas');
          canvas.width = targetWidth;
          canvas.height = targetHeight;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(rawDataUrl);
            return;
          }

          ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
          const outputType = file.type === 'image/png' && rawDataUrl.length < 350_000 ? 'image/png' : 'image/jpeg';
          const compressed = canvas.toDataURL(outputType, quality);
          resolve(compressed || rawDataUrl);
        } catch {
          resolve(rawDataUrl);
        }
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}
