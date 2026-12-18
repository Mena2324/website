export function resizeImageFileToDataUrl(
  file: File,
  maxDimension = 1200,
  quality = 0.8,
  maxLengthChars = 280_000,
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
              allowPng && file.type === 'image/png' && rawDataUrl.length < 120_000 ? 'image/png' : 'image/jpeg';
            return canvas.toDataURL(outputType, q) || rawDataUrl;
          };

          let compressed = renderScaled(maxDimension, quality, true);
          if (compressed.length > maxLengthChars) {
            compressed = renderScaled(Math.min(maxDimension, 900), 0.72, false);
          }
          if (compressed.length > maxLengthChars) {
            compressed = renderScaled(Math.min(maxDimension, 720), 0.6, false);
          }
          if (compressed.length > maxLengthChars) {
            compressed = renderScaled(Math.min(maxDimension, 560), 0.5, false);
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

export function compressDataUrlIfNeeded(dataUrl: string, maxLengthChars = 280_000): Promise<string> {
  if (!dataUrl || !dataUrl.startsWith('data:image/') || dataUrl.length <= maxLengthChars) {
    return Promise.resolve(dataUrl);
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.onerror = () => resolve(dataUrl);
    img.onload = () => {
      try {
        const { naturalWidth, naturalHeight } = img;
        if (!naturalWidth || !naturalHeight) {
          resolve(dataUrl);
          return;
        }
        const attempts: [number, number][] = [
          [900, 0.72],
          [720, 0.62],
          [560, 0.52],
          [420, 0.45],
        ];
        for (const [limit, q] of attempts) {
          const scale = Math.min(1, limit / Math.max(naturalWidth, naturalHeight));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(naturalWidth * scale));
          canvas.height = Math.max(1, Math.round(naturalHeight * scale));
          const ctx = canvas.getContext('2d');
          if (!ctx) break;
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const candidate = canvas.toDataURL('image/jpeg', q);
          if (candidate && candidate.length <= maxLengthChars) {
            resolve(candidate);
            return;
          }
        }
        resolve(dataUrl.slice(0, maxLengthChars));
      } catch {
        resolve(dataUrl);
      }
    };
    img.src = dataUrl;
  });
}
