/**
 * Convierte un archivo de imagen (JPG, PNG, etc.) a formato .webp en el navegador
 * redimensionando si excede `maxWidth`, antes de subirlo a Firebase Storage.
 */
export async function convertImageToWebP(
  file: File,
  maxWidth = 1600,
  quality = 0.85
): Promise<{ blob: Blob; filename: string }> {
  const baseName = file.name
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 60);

  if (typeof document === 'undefined' || !file.type.startsWith('image/')) {
    return { blob: file, filename: `${Date.now()}_${baseName || 'image'}.webp` };
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      try {
        let { width, height } = img;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');

        if (!ctx) {
          resolve({ blob: file, filename: `${Date.now()}_${file.name}` });
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve({ blob, filename: `${Date.now()}_${baseName || 'image'}.webp` });
            } else {
              resolve({ blob: file, filename: `${Date.now()}_${file.name}` });
            }
          },
          'image/webp',
          quality
        );
      } catch {
        resolve({ blob: file, filename: `${Date.now()}_${file.name}` });
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({ blob: file, filename: `${Date.now()}_${file.name}` });
    };

    img.src = objectUrl;
  });
}
