/**
 * Bulut Depolama Yöneticisi (Supabase Storage & Fallback DB Storage)
 * Özel (private) depolama alanı ve yetkilendirilmiş akış desteği
 */

function getStorageConfig() {
  return {
    supabaseUrl: process.env.SUPABASE_URL,
    supabaseKey: process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY,
    bucket: process.env.SUPABASE_STORAGE_BUCKET || 'mini-drive',
  };
}

function encodeStoragePath(storagePath: string): string {
  return storagePath.split('/').map(encodeURIComponent).join('/');
}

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
  const { supabaseUrl, supabaseKey, bucket } = getStorageConfig();

  if (supabaseUrl && supabaseKey) {
    try {
      const uploadUrl = `${supabaseUrl}/storage/v1/object/${bucket}/${encodeStoragePath(storagePath)}`;
      const res = await fetch(uploadUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${supabaseKey}`,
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
  const { supabaseUrl, supabaseKey, bucket } = getStorageConfig();

  if (provider === 'supabase' && supabaseUrl && supabaseKey) {
    try {
      const deleteUrl = `${supabaseUrl}/storage/v1/object/${bucket}`;
      const res = await fetch(deleteUrl, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${supabaseKey}`,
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
  const { supabaseUrl, supabaseKey, bucket } = getStorageConfig();

  if (provider === 'supabase' && supabaseUrl && supabaseKey) {
    try {
      const getUrl = `${supabaseUrl}/storage/v1/object/authenticated/${bucket}/${encodeStoragePath(storagePath)}`;
      const res = await fetch(getUrl, {
        headers: {
          Authorization: `Bearer ${supabaseKey}`,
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
