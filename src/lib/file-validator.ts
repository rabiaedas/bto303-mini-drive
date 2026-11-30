export const MAX_FILE_SIZE = 3 * 1024 * 1024; // 3 MB
export const MAX_USER_QUOTA = 20 * 1024 * 1024; // 20 MB

export interface ValidatedFileType {
  mime: string;
  ext: string;
}

/**
 * Dosya adı temizleme (Path Traversal, XSS ve geçersiz karakter koruması)
 */
export function sanitizeFileName(fileName: string): string {
  if (!fileName || typeof fileName !== 'string') {
    return 'isimsiz_dosya';
  }

  // Yol karakterlerini (../, ..\, /, \) ve tehlikeli karakterleri temizle
  let clean = fileName
    .replace(/[/\\]+/g, '_')
    .replace(/\.\.+/g, '.')
    .replace(/[\x00-\x1f\x7f<>:"|?*]/g, '')
    .trim();

  // Gizli dosya başlangıcını önle
  if (clean.startsWith('.')) {
    clean = 'dosya' + clean;
  }

  // Aşırı uzun dosya adını kısalt
  if (clean.length > 100) {
    const ext = clean.lastIndexOf('.') > 0 ? clean.substring(clean.lastIndexOf('.')) : '';
    clean = clean.substring(0, 95 - ext.length) + ext;
  }

  return clean || 'dosya';
}

/**
 * Dosya içeriğinin (Magic Bytes) gerçek türünü tespit eder.
 * Yalnızca jpg, png, webp ve pdf izin verilir.
 */
export function detectRealMimeType(buffer: Buffer): ValidatedFileType | null {
  if (!buffer || buffer.length < 12) return null;

  // 1. JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: 'image/jpeg', ext: 'jpg' };
  }

  // 2. PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { mime: 'image/png', ext: 'png' };
  }

  // 3. PDF: %PDF (25 50 44 46)
  if (buffer[0] === 0x25 && buffer[1] === 0x50 && buffer[2] === 0x44 && buffer[3] === 0x46) {
    return { mime: 'application/pdf', ext: 'pdf' };
  }

  // 4. WEBP: RIFF....WEBP (52 49 46 46 ... 57 45 42 50)
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return { mime: 'image/webp', ext: 'webp' };
  }

  return null;
}

/**
 * Aynı klasörde aynı isimli dosya varsa güvenli numara ekler: dosya (1).pdf
 */
export function generateUniqueFileName(baseName: string, existingNames: string[]): string {
  if (!existingNames.includes(baseName)) return baseName;

  const dotIndex = baseName.lastIndexOf('.');
  const namePart = dotIndex > 0 ? baseName.substring(0, dotIndex) : baseName;
  const extPart = dotIndex > 0 ? baseName.substring(dotIndex) : '';

  let counter = 1;
  let candidate = `${namePart} (${counter})${extPart}`;
  while (existingNames.includes(candidate)) {
    counter++;
    candidate = `${namePart} (${counter})${extPart}`;
  }
  return candidate;
}

/**
 * Boyut formatlayıcı (Bayt -> KB / MB)
 */
export function formatBytes(bytes: number, decimals = 1): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}
