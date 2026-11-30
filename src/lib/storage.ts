/**
 * Bulut Depolama Yöneticisi (Supabase Storage & Fallback DB Storage)
 * Özel (private) depolama alanı ve yetkilendirilmiş akış desteği
 */

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
const BUCKET = process.env.SUPABASE_STORAGE_BUCKET || 'mini-drive';

export interface UploadResult {
  storagePath: string;
  storageProvider: 'supabase' | 'database';
  contentBase64?: string;
}

/**
 * Dosyayı bulut depolamaya yükler.
 * Supabase Storage yapılandırılmışsa doğrudan özel depoya yükler;
 * yapılandırılmamışsa yedekli olarak veritabanı BLOB katmanında saklar.
 */
export async function uploadToStorage(
  storagePath: string,
  buffer: Buffer,
  mimeType: string
): Promise<UploadResult> {
  if (SUPABASE_URL && SUPABASE_KEY) {
    try {
      const uploadUrl = `${SUPABASE_URL}/storage/v1/object/${BUCKET}/${encodeURIComponent(storagePath)}`;
      const res = await fetch(uploadUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${SUPABASE_KEY}`,
          'Content-Type': mimeType,
          'x-upsert': 'true',
        },
        body: new Uint8Array(buffer),
      });

      if (res.ok) {
        return {
          storagePath,
          storageProvider: 'supabase',
        };
      } else {
        console.warn('Supabase storage upload failed, falling back to database BLOB:', await res.text());
      }
    } catch (err) {
      console.warn('Supabase storage exception, falling back:', err);
    }
  }

  // Yedekli Bulut/Veritabanı Saklama
  return {
    storagePath,
    storageProvider: 'database',
    contentBase64: buffer.toString('base64'),
  };
}

/**
 * Bulut depolamadaki dosyayı siler (Depo - Veritabanı tutarlılığı için)
 */
export async function deleteFromStorage(
  storagePath: string,
  provider: string
): Promise<boolean> {
  if (provider === 'supabase' && SUPABASE_URL && SUPABASE_KEY) {
    try {
      const deleteUrl = `${SUPABASE_URL}/storage/v1/object/${BUCKET}`;
      const res = await fetch(deleteUrl, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${SUPABASE_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ prefixes: [storagePath] }),
      });
      return res.ok;
    } catch (e) {
      console.error('Supabase delete error:', e);
      return false;
    }
  }
  return true;
}

/**
 * Dosya içeriğini Buffer olarak getirir (Yetkilendirilmiş indirme ve önizleme için)
 */
export async function getFileBuffer(
  storagePath: string,
  provider: string,
  fallbackBase64?: string | null
): Promise<Buffer | null> {
  if (provider === 'supabase' && SUPABASE_URL && SUPABASE_KEY) {
    try {
      const getUrl = `${SUPABASE_URL}/storage/v1/object/authenticated/${BUCKET}/${encodeURIComponent(storagePath)}`;
      const res = await fetch(getUrl, {
        headers: {
          Authorization: `Bearer ${SUPABASE_KEY}`,
        },
      });
      if (res.ok) {
        const arrayBuf = await res.arrayBuffer();
        return Buffer.from(arrayBuf);
      }
    } catch (e) {
      console.warn('Supabase getFileBuffer error, falling back:', e);
    }
  }

  if (fallbackBase64) {
    return Buffer.from(fallbackBase64, 'base64');
  }

  return null;
}
