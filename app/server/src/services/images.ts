import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

// Keep sharp memory bounded for low-RAM shared VPS environments (<= 1 GB allocated)
sharp.concurrency(1);
sharp.cache(false);

const ALLOWED_FORMATS = new Set(['jpeg', 'png', 'webp', 'avif', 'gif']);

export interface SavedImagePair {
  fileFull: string;
  fileThumb: string;
  fullBytes: number;
  thumbBytes: number;
  width: number;
  height: number;
}

export async function ensureUploadsDir(uploadsDir: string): Promise<void> {
  await fs.mkdir(uploadsDir, { recursive: true });
}

export async function processAndSaveImage(
  buffer: Buffer,
  uploadsDir: string,
  basePrefix?: string
): Promise<SavedImagePair> {
  if (!buffer || buffer.length === 0) {
    throw new Error('El archivo de imagen está vacío.');
  }

  let metadata: sharp.Metadata;
  try {
    metadata = await sharp(buffer, { limitInputPixels: 40_000_000 }).metadata();
  } catch {
    throw new Error('El archivo no es una imagen válida.');
  }

  if (!metadata.format || !ALLOWED_FORMATS.has(metadata.format)) {
    throw new Error('Formato no compatible. Sube una foto desde tu galería o cámara (JPG o PNG).');
  }

  await ensureUploadsDir(uploadsDir);

  const safePrefix = basePrefix
    ? basePrefix.toLowerCase().replace(/[^a-z0-9-_]/g, '').slice(0, 32) + '-'
    : '';
  const id = `${safePrefix}${crypto.randomUUID()}`;
  const fileFull = `${id}-full.webp`;
  const fileThumb = `${id}-thumb.webp`;

  const fullPath = path.join(uploadsDir, fileFull);
  const thumbPath = path.join(uploadsDir, fileThumb);

  const fullInfo = await sharp(buffer)
    .rotate()
    .resize({ width: 1024, height: 1024, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 84, effort: 4 })
    .toFile(fullPath);

  const thumbInfo = await sharp(buffer)
    .rotate()
    .resize({ width: 480, height: 480, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 80, effort: 4 })
    .toFile(thumbPath);

  return {
    fileFull,
    fileThumb,
    fullBytes: fullInfo.size,
    thumbBytes: thumbInfo.size,
    width: fullInfo.width,
    height: fullInfo.height,
  };
}

export async function deleteImageFiles(
  uploadsDir: string,
  fileFull: string,
  fileThumb: string
): Promise<void> {
  const targets = [fileFull, fileThumb]
    .map((name) => path.basename(name))
    .filter((name) => name.length > 0 && name !== '.' && name !== '..');

  await Promise.all(
    targets.map(async (safeName) => {
      try {
        await fs.unlink(path.join(uploadsDir, safeName));
      } catch (err: unknown) {
        const code = (err as { code?: string })?.code;
        if (code !== 'ENOENT') {
          throw err;
        }
      }
    })
  );
}
