import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { storage } from '../lib/firebase';

export interface CompressOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  allowPng?: boolean;
  preservePng?: boolean;
  maxBytes?: number;
}

export function validateImageFile(file: File, allowPng = false, maxFileSizeMB = 4): string | null {
  const lower = file.name.toLowerCase();
  const isJpg = file.type === 'image/jpeg' || lower.endsWith('.jpg') || lower.endsWith('.jpeg');
  const isPng = file.type === 'image/png' || lower.endsWith('.png');
  const isWebp = file.type === 'image/webp' || lower.endsWith('.webp');

  if (!isJpg && !(allowPng && (isPng || isWebp))) {
    return allowPng
      ? 'Mohon unggah file gambar berformat .jpg, .jpeg, atau .png.'
      : 'Mohon unggah file foto berformat .jpg atau .jpeg.';
  }

  if (file.size > maxFileSizeMB * 1024 * 1024) {
    return `Ukuran maksimal file gambar adalah ${maxFileSizeMB} MB.`;
  }

  return null;
}

export async function compressImageToDataUrl(
  file: File,
  options: CompressOptions = {}
): Promise<string> {
  const {
    maxWidth = 420,
    maxHeight = 420,
    quality = 0.72,
    preservePng = false,
    maxBytes = 115000,
  } = options;
  const isPngFile =
    preservePng && (file.type === 'image/png' || file.name.toLowerCase().endsWith('.png'));

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let curMax = Math.max(maxWidth, maxHeight);
        let curQ = quality;

        const encode = (limit: number, q: number): string => {
          const scale = Math.min(1, limit / Math.max(img.width, img.height));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('Canvas tidak tersedia');
          if (!isPngFile) {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, w, h);
          }
          ctx.drawImage(img, 0, 0, w, h);
          return isPngFile
            ? canvas.toDataURL('image/png')
            : canvas.toDataURL('image/jpeg', q);
        };

        try {
          let result = encode(curMax, curQ);
          let attempts = 0;
          while (result.length > maxBytes && attempts < 6) {
            curQ = Math.max(0.42, curQ - 0.08);
            curMax = Math.max(140, Math.round(curMax * 0.78));
            result = encode(curMax, curQ);
            attempts += 1;
          }
          resolve(result);
        } catch (err) {
          reject(err);
        }
      };
      img.onerror = () => reject(new Error('Gagal membaca gambar'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Gagal membaca file'));
    reader.readAsDataURL(file);
  });
}

export async function uploadImageWithFallback(
  file: File,
  storagePath: string,
  previewDataUrl: string,
  canUseStorage: boolean,
  maxFallbackBytes = 115000
): Promise<string> {
  if (canUseStorage) {
    try {
      const storageRef = ref(storage, storagePath);
      await uploadBytes(storageRef, file, { contentType: file.type || 'image/jpeg' });
      const url = await getDownloadURL(storageRef);
      if (url && url.length <= 500) {
        return url;
      }
      return url;
    } catch {
      // Fallback to compressed JPEG data URL when Storage CORS/rules are unavailable
    }
  }
  return previewDataUrl.length <= maxFallbackBytes ? previewDataUrl : previewDataUrl.slice(0, maxFallbackBytes);
}
