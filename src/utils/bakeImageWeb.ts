import { Platform } from 'react-native';

import type { ImageEdits } from '@/types/chat';

export async function bakeImageEditsOnWeb(
  imageUri: string,
  edits: ImageEdits,
  isHD: boolean
): Promise<string | null> {
  if (Platform.OS !== 'web' || typeof document === 'undefined') {
    return null;
  }

  return new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const maxEdge = isHD ? 2048 : 1080;
      const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(null);
        return;
      }

      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      // Draw freehand strokes normalized to canvas size
      for (const stroke of edits.strokes) {
        if (stroke.points.length < 2) continue;
        ctx.beginPath();
        ctx.strokeStyle = stroke.color;
        ctx.lineWidth = Math.max(2, (stroke.width / 320) * canvas.width);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        const first = stroke.points[0];
        ctx.moveTo(first.x * canvas.width, first.y * canvas.height);
        for (let i = 1; i < stroke.points.length; i += 1) {
          const pt = stroke.points[i];
          ctx.lineTo(pt.x * canvas.width, pt.y * canvas.height);
        }
        ctx.stroke();
      }

      // Draw text stickers normalized to canvas size
      const fontSize = Math.max(18, Math.round(canvas.width * 0.062));
      ctx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (const sticker of edits.texts) {
        const cx = sticker.x * canvas.width;
        const cy = sticker.y * canvas.height;
        const metrics = ctx.measureText(sticker.text);
        const padX = fontSize * 0.65;
        const padY = fontSize * 0.42;
        const boxW = metrics.width + padX * 2;
        const boxH = fontSize + padY * 2;

        if (sticker.hasBackdrop) {
          ctx.fillStyle = 'rgba(20, 16, 15, 0.72)';
          const r = boxH * 0.35;
          const x0 = cx - boxW / 2;
          const y0 = cy - boxH / 2;
          ctx.beginPath();
          ctx.moveTo(x0 + r, y0);
          ctx.lineTo(x0 + boxW - r, y0);
          ctx.quadraticCurveTo(x0 + boxW, y0, x0 + boxW, y0 + r);
          ctx.lineTo(x0 + boxW, y0 + boxH - r);
          ctx.quadraticCurveTo(x0 + boxW, y0 + boxH, x0 + boxW - r, y0 + boxH);
          ctx.lineTo(x0 + r, y0 + boxH);
          ctx.quadraticCurveTo(x0, y0 + boxH, x0, y0 + boxH - r);
          ctx.lineTo(x0, y0 + r);
          ctx.quadraticCurveTo(x0, y0, x0 + r, y0);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
          ctx.shadowBlur = 6;
        }

        ctx.fillStyle = sticker.color;
        ctx.fillText(sticker.text, cx, cy);
        ctx.shadowBlur = 0;
      }

      try {
        resolve(canvas.toDataURL('image/jpeg', isHD ? 0.94 : 0.76));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = imageUri;
  });
}

async function resizeImageOnWeb(
  imageUri: string,
  maxEdge: number,
  quality: number
): Promise<string> {
  if (Platform.OS !== 'web' || typeof document === 'undefined') {
    return imageUri;
  }

  return new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(imageUri);
        return;
      }

      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      try {
        resolve(canvas.toDataURL('image/jpeg', quality));
      } catch {
        resolve(imageUri);
      }
    };
    img.onerror = () => resolve(imageUri);
    img.src = imageUri;
  });
}

/**
 * Resizes and compresses a picked gallery image on Web into a durable JPEG data URI
 * so it persists cleanly in AsyncStorage across browser reloads without hitting quota.
 */
export async function prepareWallpaperUriOnWeb(
  imageUri: string
): Promise<string> {
  return resizeImageOnWeb(imageUri, 1440, 0.8);
}

/**
 * Resizes and compresses a picked profile picture on Web into a compact JPEG data URI.
 */
export async function prepareAvatarUriOnWeb(imageUri: string): Promise<string> {
  return resizeImageOnWeb(imageUri, 420, 0.85);
}
